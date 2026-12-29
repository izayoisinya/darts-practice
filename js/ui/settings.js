const SETTINGS_KEY = "dartsSettings"

const DEFAULT_SETTINGS = {
  bullMode: "fat",
  inputMode: "board",
  boardZoomReset: "manual",
  boardSize: "soft",
  boardColor: "live",
  boardUndoButton: false,
  undoSwipeDirection: "left",
  orientationMode: "auto",
  gamePanels: { round: true, stats: true },
  backupReminder: "daily"
}

// 設定画面のチェックボックスと、保存する設定のキーの対応
const GAME_PANEL_TOGGLES = { round: "gamePanelRound", stats: "gamePanelStats" }

// 保存されていない項目は表示（true）として扱う
function normalizeToggleSettings(source, keys) {
  const values = source && typeof source === "object" ? source : {}
  const result = {}
  keys.forEach(key => {
    result[key] = values[key] !== false
  })
  return result
}

function readTogglesFromForm(toggleIds) {
  const result = {}
  Object.keys(toggleIds).forEach(key => {
    const input = document.getElementById(toggleIds[key])
    result[key] = input ? input.checked : true
  })
  return result
}

function applyTogglesToForm(toggleIds, values) {
  Object.keys(toggleIds).forEach(key => {
    const input = document.getElementById(toggleIds[key])
    if (input) input.checked = values[key] !== false
  })
}

function readSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return { ...DEFAULT_SETTINGS, ...(parsed || {}) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

function writeSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

function loadSettings() {
  const settings = readSettings()

  document.getElementById("bullModeSetting").value = settings.bullMode
  const inputModeSelect = document.getElementById("inputModeSetting")
  if (inputModeSelect) {
    inputModeSelect.value = settings.inputMode === "buttons" ? "buttons" : "board"
  }
  const boardSizeSelect = document.getElementById("boardSizeSetting")
  if (boardSizeSelect) {
    boardSizeSelect.value = settings.boardSize === "steel" ? "steel" : "soft"
  }
  const boardColorSelect = document.getElementById("boardColorSetting")
  if (boardColorSelect) {
    boardColorSelect.value = settings.boardColor === "phoenix" ? "phoenix" : "live"
  }
  updateBoardColorAvailability()
  const boardZoomSelect = document.getElementById("boardZoomResetSetting")
  if (boardZoomSelect) {
    boardZoomSelect.value = settings.boardZoomReset === "round" ? "round" : "manual"
  }
  const boardUndoInput = document.getElementById("boardUndoButtonSetting")
  if (boardUndoInput) {
    boardUndoInput.checked = settings.boardUndoButton === true
  }
  const undoSwipeSelect = document.getElementById("undoSwipeSetting")
  if (undoSwipeSelect) {
    undoSwipeSelect.value = settings.undoSwipeDirection === "right" ? "right" : "left"
  }
  const orientationSelect = document.getElementById("orientationSetting")
  if (orientationSelect) {
    orientationSelect.value = settings.orientationMode
  }
  applyTogglesToForm(
    GAME_PANEL_TOGGLES,
    normalizeToggleSettings(settings.gamePanels, Object.keys(GAME_PANEL_TOGGLES))
  )
}

// Board Size が Steel のときはスティール用の色に決まるので、Board Color は選べないようにして案内を出す
function updateBoardColorAvailability() {
  const steel = document.getElementById("boardSizeSetting")?.value === "steel"
  const select = document.getElementById("boardColorSetting")
  const note = document.getElementById("boardColorSteelNote")
  if (select) select.disabled = steel
  if (note) note.hidden = !steel
}

function saveSettings() {
  const prevSettings = readSettings()

  const settings = {
    bullMode: document.getElementById("bullModeSetting").value,
    inputMode: document.getElementById("inputModeSetting")?.value || "board",
    boardZoomReset: document.getElementById("boardZoomResetSetting")?.value || "manual",
    boardSize: document.getElementById("boardSizeSetting")?.value || "soft",
    boardColor: document.getElementById("boardColorSetting")?.value || "live",
    boardUndoButton: !!document.getElementById("boardUndoButtonSetting")?.checked,
    undoSwipeDirection: document.getElementById("undoSwipeSetting")?.value || "left",
    orientationMode: document.getElementById("orientationSetting")?.value || "auto",
    gamePanels: readTogglesFromForm(GAME_PANEL_TOGGLES),
    backupReminder: document.getElementById("backupReminderSetting")?.value || "daily"
  }

  writeSettings(settings)
  updateBoardColorAvailability()

  // 画面の向きの設定を変えたときだけ向きを適用し、その結果を表示する
  // （ほかの項目を変えたときに「回転ロックが適用されませんでした」などが出ないように）
  if (prevSettings.orientationMode !== settings.orientationMode) {
    updateOrientationStatus("適用中...")
    applyOrientationMode(settings.orientationMode)
  }

  const shouldResetGame = prevSettings.bullMode !== settings.bullMode
  if (shouldResetGame) {
    localStorage.removeItem("dartsPractice")
    localStorage.removeItem("dartsPractice01")
    alert("Bull設定を変更したため現在のゲームをリセットしました")
  }
}

function updateOrientationStatus(message) {
  const status = document.getElementById("orientationStatus")
  if (!status) return
  status.textContent = message
}

function applyOrientationMode(mode) {
  if (typeof window.applyOrientationPreference !== "function") {
    updateOrientationStatus("この端末では回転設定を制御できません")
    return
  }

  window.applyOrientationPreference(mode).then(success => {
    // Free は端末のふだんの動きと同じなので、解除の命令が使えない端末でも Free と表示する
    if (success || mode === "auto") {
      if (mode === "auto") {
        updateOrientationStatus("回転モード: Free")
      } else if (mode === "portrait") {
        updateOrientationStatus("回転モード: Portrait Lock")
      } else {
        updateOrientationStatus("回転モード: Landscape Lock")
      }
      return
    }

    updateOrientationStatus("この端末/ブラウザでは回転ロックが適用されませんでした")
  })
}

function formatBytes(value) {
  if (!Number.isFinite(value) || value < 0) return "-"
  const units = ["B", "KB", "MB", "GB"]
  let size = value
  let unitIndex = 0
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }
  const digits = unitIndex === 0 ? 0 : 1
  return `${size.toFixed(digits)} ${units[unitIndex]}`
}

function backendToLabel(backend) {
  if (backend === "indexedDB") return "IndexedDB"
  if (backend === "localStorage") return "localStorage"
  return "不明"
}

async function updateStorageStatus() {
  const gameCountEl = document.getElementById("storageGameCount")
  const backendEl = document.getElementById("storageBackend")
  const usageEl = document.getElementById("storageUsage")
  const quotaEl = document.getElementById("storageQuota")
  const noteEl = document.getElementById("storageStatusNote")

  if (!gameCountEl || !backendEl || !usageEl || !quotaEl) return

  if (typeof initSessionsStorage === "function") {
    await initSessionsStorage()
  }

  const sessions = typeof readSessions === "function" ? readSessions() : []
  gameCountEl.textContent = `${(Array.isArray(sessions) ? sessions.length : 0).toLocaleString()} 件`

  const backend = typeof getSessionsStorageBackend === "function"
    ? getSessionsStorageBackend()
    : "unknown"
  backendEl.textContent = backendToLabel(backend)

  if (navigator.storage && typeof navigator.storage.estimate === "function") {
    try {
      const estimate = await navigator.storage.estimate()
      usageEl.textContent = formatBytes(Number(estimate?.usage || 0))
      quotaEl.textContent = formatBytes(Number(estimate?.quota || 0))
      if (noteEl) {
        noteEl.textContent = "容量はブラウザ全体の概算です。実データのみの正確な容量ではありません。"
      }
      return
    } catch {
      // fall through
    }
  }

  usageEl.textContent = "取得不可"
  quotaEl.textContent = "取得不可"
  if (noteEl) {
    noteEl.textContent = "このブラウザでは容量見積もりAPIを利用できません。"
  }
}

// ===============================
// ===== バックアップ（書き出し・読み込み） =====
// ===============================
function setBackupStatus(message) {
  const el = document.getElementById("backupStatus")
  if (el) el.textContent = message
}

// 書き出し（ファイルへの保存と、最後にバックアップした日時の記録は backup_ui.js の saveBackupFile()）
async function exportBackup() {
  const result = await saveBackupFile()
  if (result.status === "cancelled") {
    setBackupStatus("書き出しをキャンセルしました")
    return
  }
  setBackupStatus(`ゲーム ${result.sessions.toLocaleString()} 件と日別メモ ${result.notes} 件を書き出しました`)
  updateBackupInfo()
}

// 最後にバックアップした日時と、自動削除からの保護の状態
async function updateBackupInfo() {
  const last = document.getElementById("backupLastInfo")
  if (last) last.textContent = getBackupLastText()

  const protect = document.getElementById("backupProtectInfo")
  if (!protect) return
  const persisted = await requestPersistentStorage()
  protect.textContent = persisted === true
    ? "ブラウザによる自動削除：保護されています（自分でブラウザのデータを消すと消えます）"
    : persisted === false
      ? "ブラウザによる自動削除：保護されていません（容量が足りないときなどに消えることがあります）"
      : "ブラウザによる自動削除：このブラウザでは確認できません"
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ""))
    reader.onerror = () => reject(new Error("ファイルを読み込めませんでした"))
    reader.readAsText(file)
  })
}

async function importBackupFile(file) {
  if (!file) return

  try {
    if (typeof initSessionsStorage === "function") {
      await initSessionsStorage()
    }
    if (typeof initPracticeStorage === "function") {
      await initPracticeStorage()
    }

    const data = parseBackupText(await readFileAsText(file))
    const plan = planBackupImport(data)
    const newCount = plan.newSessions.length

    const gearCount = plan.updatedGearCount || 0
    const practiceCount = plan.newPracticeThrows || 0

    if (newCount === 0 && plan.updatedNoteCount === 0 && gearCount === 0 && practiceCount === 0) {
      setBackupStatus("追加するデータはありませんでした（すべて取り込み済みです）")
      alert("追加するデータはありませんでした（すべて取り込み済みです）")
      return
    }

    const ok = confirm(
      `ファイル内のゲーム ${plan.totalSessions.toLocaleString()} 件のうち、` +
      `まだない ${newCount.toLocaleString()} 件を追加します。\n` +
      `日別メモは ${plan.updatedNoteCount} 件を追加・更新します。\n` +
      (gearCount ? `セッティング（パーツと日ごとの記録）は ${gearCount} 件を追加・更新します。\n` : "") +
      (practiceCount ? `練習モードの投げは ${practiceCount.toLocaleString()} 投を追加します。\n` : "") +
      "\n" +
      "今の記録は消えません。読み込みますか？"
    )
    if (!ok) {
      setBackupStatus("読み込みをキャンセルしました")
      return
    }

    await applyBackupImport(plan)
    // バックアップから戻した記録は、すでにファイルにあるので「バックアップ済み」として数える（すぐに声をかけない）
    markBackupDone(readSessions().length)
    updateBackupInfo()

    setBackupStatus(`ゲーム ${newCount.toLocaleString()} 件と日別メモ ${plan.updatedNoteCount} 件${gearCount ? `、セッティング ${gearCount} 件` : ""}${practiceCount ? `、練習 ${practiceCount.toLocaleString()} 投` : ""}を読み込みました`)
    await updateStorageStatus()
  } catch (error) {
    const message = error && error.message ? error.message : "読み込みに失敗しました"
    setBackupStatus(message)
    alert(message)
  }
}

function initBackupControls() {
  updateBackupInfo()

  const reminder = document.getElementById("backupReminderSetting")
  if (reminder) {
    reminder.value = getBackupReminderMode()
    reminder.addEventListener("change", saveSettings)
  }

  // メニュー画面の「読み込みへ」から来たときは、バックアップの欄を見せる
  if (location.hash === "#backup") {
    const panel = document.getElementById("backup")
    if (panel) {
      panel.scrollIntoView({ block: "start" })
      panel.classList.add("is-highlighted")
    }
  }

  const exportBtn = document.getElementById("exportBackupBtn")
  const importBtn = document.getElementById("importBackupBtn")
  const importInput = document.getElementById("importBackupInput")

  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      exportBackup().catch(() => setBackupStatus("書き出しに失敗しました"))
    })
  }

  if (importBtn && importInput) {
    importBtn.addEventListener("click", () => importInput.click())

    importInput.addEventListener("change", async () => {
      const file = importInput.files && importInput.files[0]
      await importBackupFile(file)
      // 同じファイルをもう一度選べるようにする
      importInput.value = ""
    })
  }
}

// ===============================
// ===== 画面の配置のプレビュー ====
// ===============================
// カウントアップ画面（横向き・縦向き）の並びを、今のフォームの値で簡単な図にする。
// 実際の画面の目安（端末の大きさで細かな配置は変わる）
function getPreviewSettingsFromForm() {
  return {
    inputMode: document.getElementById("inputModeSetting")?.value || "board",
    boardColor: document.getElementById("boardColorSetting")?.value || "live",
    boardSize: document.getElementById("boardSizeSetting")?.value || "soft",
    boardUndoButton: !!document.getElementById("boardUndoButtonSetting")?.checked,
    gamePanels: readTogglesFromForm(GAME_PANEL_TOGGLES)
  }
}

function renderPreviewInput(settings, landscape) {

  const board = settings.inputMode !== "buttons"
  const showUndo = !board || settings.boardUndoButton
  const inputOnly = !settings.gamePanels.round && !settings.gamePanels.stats

  // ボードの色（設定の Board Color。Board Size が Steel のときはスティール用の色。lay_input.css のボードの色に合わせる）
  const colors = settings.boardSize === "steel"
    ? { ring: "#cf2a2f", ring2: "#1d8a4e", single: "#7d776b", outerBull: "#1d8a4e", innerBull: "#cf2a2f" }
    : settings.boardColor === "phoenix"
      ? { ring: "#cf2a2f", ring2: "#1d8a4e", single: "#7d776b", outerBull: "#cf2a2f", innerBull: "#161616" }
      : { ring: "#e0262b", ring2: "#1f5fd6", single: "#838383", outerBull: "#e0262b", innerBull: "#1a1a1a" }

  let main
  if (board) {
    // 縦横の短い方に合わせた円（上詰め。実際のボードと同じ置き方）
    main = `
      <div class="pv-board-wrap">
        <svg class="pv-board" viewBox="-1 -1 2 2" preserveAspectRatio="xMidYMin meet">
          <circle r="1" fill="#0b0e13"/>
          <circle r="0.86" fill="${colors.ring}"/>
          <circle r="0.8" fill="${colors.single}"/>
          <circle r="0.54" fill="${colors.ring2}"/>
          <circle r="0.48" fill="${colors.single}"/>
          <circle r="0.13" fill="${colors.outerBull}"/>
          <circle r="0.06" fill="${colors.innerBull}"/>
        </svg>
      </div>`
  } else {
    const cells = Array.from({ length: 20 }, () => "<span></span>").join("")
    main = `<div class="pv-buttons">${cells}<span class="pv-special"></span><span class="pv-special"></span><span class="pv-special"></span></div>`
  }

  // 横向きの Input だけ・ボード・戻るボタンなしのときは、ボードの四隅にパネルが出る
  const corners = landscape && inputOnly && board && !settings.boardUndoButton
    ? `<span class="pv-corner tl">Awards</span><span class="pv-corner bl">Map</span>` +
      `<span class="pv-corner tr">Graph</span><span class="pv-corner br">Stats</span>`
    : ""

  return `
    <div class="pv-area pv-input">
      ${inputOnly ? "" : `<span class="pv-area-label">Input</span>`}
      <div class="pv-input-body">
        ${main}
        ${showUndo ? `<span class="pv-undo">戻る</span>` : ""}
        ${corners}
      </div>
    </div>
  `
}

function renderPreviewScreen(settings, landscape) {

  const rounds = settings.gamePanels.round
    ? `<div class="pv-area pv-rounds"><span class="pv-area-label">Rounds</span><div class="pv-lines">${"<span></span>".repeat(landscape ? 8 : 3)}</div></div>`
    : ""
  const stats = settings.gamePanels.stats
    ? `<div class="pv-area pv-stats"><span class="pv-area-label">Stats</span><div class="pv-tiles">${"<span></span>".repeat(landscape ? 6 : 4)}</div></div>`
    : ""
  const input = renderPreviewInput(settings, landscape)

  return `
    <div class="pv-screen ${landscape ? "landscape-screen" : "portrait-screen"}">
      <div class="pv-header">
        <span class="pv-score"></span>
        <span class="pv-round"><span></span><span></span><span></span></span>
        <span class="pv-next"></span>
      </div>
      <div class="pv-body">
        ${landscape ? rounds + input + stats : input + rounds + stats}
      </div>
    </div>
  `
}

function renderLayoutPreview(flashTarget = null) {

  const box = document.getElementById("layoutPreview")
  if (!box) return

  const settings = getPreviewSettingsFromForm()

  box.innerHTML = `
    <figure class="pv-figure" data-preview="game">
      <figcaption class="pv-caption">COUNT-UP（横）</figcaption>
      ${renderPreviewScreen(settings, true)}
    </figure>
    <figure class="pv-figure" data-preview="game">
      <figcaption class="pv-caption">（縦）</figcaption>
      ${renderPreviewScreen(settings, false)}
    </figure>
  `

  const note = document.getElementById("layoutPreviewNote")
  if (note) note.textContent = getLayoutPreviewNote(settings)

  // 変えた設定に関係するプレビューを少し光らせる
  if (flashTarget) {
    box.querySelectorAll(`[data-preview="${flashTarget}"] .pv-screen`)
      .forEach(el => el.classList.add("pv-flash"))
  }
}

function getLayoutPreviewNote(settings) {

  const board = settings.inputMode !== "buttons"
  const inputOnly = !settings.gamePanels.round && !settings.gamePanels.stats

  if (inputOnly && board && !settings.boardUndoButton) {
    return "Input だけのときは、横向きでボードの四隅に Awards・ヒートマップ・グラフ・Stats を表示します（画面に余裕があるとき）。配置は端末の大きさで少し変わります。"
  }
  if (inputOnly && board) {
    return "戻るボタンを表示しているときは、ボードの四隅のパネルは出ません。配置は端末の大きさで少し変わります。"
  }
  return "実際の配置は端末の大きさで少し変わります。"
}

// プレビューに関係する設定を変えたら描き直す
function setupLayoutPreview() {

  const watch = [
    ["inputModeSetting", "game"],
    ["boardColorSetting", "game"],
    ["boardSizeSetting", "game"],
    ["boardUndoButtonSetting", "game"]
  ]
    .concat(Object.values(GAME_PANEL_TOGGLES).map(id => [id, "game"]))

  watch.forEach(([id, target]) => {
    const input = document.getElementById(id)
    if (input) input.addEventListener("change", () => renderLayoutPreview(target))
  })

  renderLayoutPreview()
}

async function initSettingsPage() {
  const bullSelect = document.getElementById("bullModeSetting")
  const roundSelect = document.getElementById("roundSetting")
  const inputModeSelect = document.getElementById("inputModeSetting")
  const orientationSelect = document.getElementById("orientationSetting")
  const refreshStatusBtn = document.getElementById("refreshStorageStatusBtn")

  if (!bullSelect) return

  bullSelect.addEventListener("change", saveSettings)
  if (roundSelect) {
    roundSelect.addEventListener("change", saveSettings)
  }
  if (inputModeSelect) {
    inputModeSelect.addEventListener("change", saveSettings)
  }
  ["boardZoomResetSetting", "boardSizeSetting", "boardColorSetting", "boardUndoButtonSetting", "undoSwipeSetting"].forEach(id => {
    const input = document.getElementById(id)
    if (input) input.addEventListener("change", saveSettings)
  })
  Object.values(GAME_PANEL_TOGGLES)
    .forEach(id => {
      const input = document.getElementById(id)
      if (input) input.addEventListener("change", saveSettings)
    })
  if (orientationSelect) {
    orientationSelect.addEventListener("change", saveSettings)
  }
  if (refreshStatusBtn) {
    refreshStatusBtn.addEventListener("click", () => {
      updateStorageStatus()
    })
  }

  initBackupControls()

  loadSettings()
  setupLayoutPreview()
  // 向きを適用する関数（main.js の applyOrientationPreference）は、このファイルより後に読み込まれるため、
  // ページの読み込みが終わってから適用する
  window.addEventListener("DOMContentLoaded", () => {
    applyOrientationMode(readSettings().orientationMode)
  })
  await updateStorageStatus()
}

initSettingsPage()