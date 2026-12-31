# ダーツアプリ設計書

| 項目 | 内容 |
| --- | --- |
| 作成者 | マチル |
| 初版 | 2026.3.23（LaTeX 版） |
| 最終更新 | 2026.9.30（現行コードに合わせて全面改訂・Markdown 化） |

## 目次

1. [はじめに](#1-はじめに)
2. [目的](#2-目的)
3. [開発環境](#3-開発環境)
4. [画面構成](#4-画面構成)
5. [ディレクトリ構成](#5-ディレクトリ構成)
6. [データ設計](#6-データ設計)
7. [データフロー](#7-データフロー)
8. [モジュール責務定義](#8-モジュール責務定義)
9. [PWA（オフライン対応）](#9-pwaオフライン対応)
10. [現状の課題](#10-現状の課題)
11. [今後の拡張予定](#11-今後の拡張予定)
12. [更新履歴](#12-更新履歴)

---

## 1. はじめに

この文書は、ダーツアプリ開発プロジェクトの設計書である。個人開発のプロジェクトではあるが、各ファイルの責務などを改めて確認するために、簡易的に設計書としてまとめる。

主に JavaScript の責務や関数、CSS の責務などがわからなくならないようにするための資料である。コードを変更した際は、本書も合わせて更新する。

## 2. 目的

本アプリは、ダーツ技術の向上のために、ダーツを家で投げる際の練習を補助し、データを分析することを目的とする。DARTSLIVE などの対戦中心のアプリではなく、練習分析に特化したツールとする。最終的にはアプリケーションとして一般公開を視野に開発する。

現在は、メイン画面・カウントアップ画面・データ表示画面・設定画面・お知らせ画面の 5 画面で構成されている。ゲームの種類はカウントアップ・01・クリケットで、今後ハーフイット・シュートアウトなどのゲームも実装を予定している。

基本的には iPad Pro 11inch の横画面表示での使用を想定しているが、一般公開した場合はスマートフォンで使用するユーザーが多いと考えられる。そのため、各端末での動作テストも行いながら開発する。

## 3. 開発環境

GitHub 上のリポジトリ（`izayoisinya/darts-practice`）を iPad 及びタブレット端末から編集する形式で開発を行う。

| 時期 | 環境 |
| --- | --- |
| 初期 | ChatGPT |
| 〜2026.3 | GitHub Copilot（Web）＋ Spck Editor |
| 〜2026.9 | VS Code ＋ GitHub Copilot |
| 2026.9〜 | Claude Code（Web）。作業ブランチ → PR → `main` へマージ |

- 言語：HTML / CSS / JavaScript（フレームワーク・ビルドツールなし）
- 動作確認：静的サーバー（例：`python3 -m http.server 8000`）で配信してブラウザで開く

### 3.1 端末

**開発及びテストに用いる端末**

| 端末 | 用途 |
| --- | --- |
| iPad Pro 11inch（第 2 世代） | メインの開発端末 |
| iPad Air 11inch（M2 チップ） | 資料の表示、アプリのテスト |
| REDMAGIC Astra | 主にテスト。場合によっては編集作業も行う |

**テストに用いる端末**

| 端末 | 備考 |
| --- | --- |
| Nothing Phone (3) | メインのテスト端末 |
| AQUOS sense 9 | |
| OPPO Reno 11A | |
| Redmi 12 5G | |
| iPhone XR | |
| iPhone 7 | 古い iOS Safari。新しすぎる JS/CSS 機能を避ける目安 |

大枠ができたらメインのテスト端末以外でも確認する。

## 4. 画面構成

画面は以下の 6 つの HTML で構成される。画面の画像は `docs/images/` にあり、サンプルデータを入れた状態で撮影したものである。

| ファイル | 画面 |
| --- | --- |
| `index.html` | メイン画面（メニュー） |
| `countup.html` | カウントアップ画面 |
| `data.html` | データ表示画面（見出しは Data。メニューの名前に合わせる） |
| `settings.html` | 設定画面 |
| `news.html` | お知らせ画面 |
| `practice.html` | 練習画面（フリースロー・ブル練。4.6） |

メイン画面以外では、画面右端の細い帯（幅 10px）をタップするか、画面の右端から 48px 以内（Android は OS の「戻る」ジェスチャーが端を使うため 96px 以内）で触れて左へスワイプするとサイドメニューが右から横にすべって出てきて、各画面へ遷移できる。メニューを右へスワイプするか、外側をタップすると閉じる。スワイプ中はメニューが指に合わせて動き、離したときに半分以上（または素早く）動かしていれば開閉する（`main.js` の `setupSideMenu()` / `setSideMenuOpen()`、`lay_menu.css`）。メニューの中身は、ステータスバー・ホームバー・横向きの丸い角に重ならないよう安全領域の分だけ内側に寄せる。中身は全画面共通で、`core.js` の `renderSideMenu()` が `SIDE_MENU_GROUPS` から作る（各 HTML には空の `<div id="sideMenu">` だけを置く。`initApp()` の最初に呼ぶ）。ボタンは Main Menu の下にグループ（`.menu-group`）で分ける：Game（CountUp・01・Cricket）、Practice（Free Throw・Bull）、Utility（Data・Settings・Info）、カウントアップ画面だけ This Game（Reset Game。赤系の色）。今いる画面のボタンは色を変え（`.current`）、押すと画面を開き直さずメニューを閉じる。スワイプは document 全体で受けるので、ボードなどの上から始めても開ける。（`isSideMenuSwipeStart()` / `getSideMenuSwipeZone()`）。パソコン（`body.desktop`）では細い帯に気づきにくいので、右端の真ん中に「MENU」のつまみ（`.menu-edge::after`）を出し、クリックで開く。キーボードでは、つまみ（Tab で選べる）の Enter / Space で開き、Tab でメニューのボタンに入ると開き、Esc で閉じる。

**左上の戻るボタン**：設定・お知らせ・データ画面のヘッダーの左上に「‹ Menu」を置き、メインメニューに戻れるようにした（ホーム画面アプリにはブラウザの戻るがなく、サイドメニューのスワイプは気付きにくいため）。見た目は `base.css` の `.header-back`。データ画面ではトップのとき「‹ Menu」、History / Stats を開いているときは同じボタンが「‹ Top」（データのトップへ）になる（`data_hub.js` の `setDataHubOpen()`）。ゲーム画面はヘッダーに点数などが詰まっていて、押し間違えてゲームを離れないよう置かない（サイドメニューから戻る）。

**画面の左右の余白**：ゲーム・データ・設定・お知らせの各画面のヘッダーと中身の左右の余白は、`base.css` の `--gutter-left` / `--gutter-right`（`--gutter`：スマホ 12px、それ以外 20px に、その側の安全領域を足したもの）で左右同じにそろえる。以前はサイドメニューの帯の分だけ右を広く空けていたが、帯を余白より細くしたので不要になった。

**ブラウザの「端からスワイプして戻る・進む」を止める**：画面の左右の端（10px 以内。画面の余白より狭くして、端のボタンのタップを止めないようにする）から触れたときは、そのタッチの既定の動きを止める（`main.js` の `setupEdgeSwipeGuard()`。iPhone / iPad の Safari 向け）。横スクロールでの戻る・進む（Chrome / Android など）は `base.css` の `overscroll-behavior-x: none` で止める。端のタップではクリックが出なくなるので、右端の帯のタップと、外側の幕の端のタップはスワイプの処理の中で開閉する。サイドメニューの「Reset Game」（`forceResetGame()`：進行中のゲームだけをリセット。保存済みの記録は消さない）はカウントアップ画面にだけ置く。

### 4.1 index.html（メイン画面）

![メイン画面（タブレット横）](images/menu_tablet.jpg)

アプリを起動してすぐの画面。以下のブロックで構成される。

| ブロック | 内容 |
| --- | --- |
| バックアップの声かけ | ポップアップ（`#backupReminderPopup` の中の `#backupReminder`。`backup_ui.js`。画面の並びを変えないよう、メニューの中には置かない。外を押すか [閉じる] で閉じ、アプリを開き直すまで出さない〔sessionStorage `dartsBackupPopupClosed`〕）。前回のバックアップから日付が変わって記録が増えていたら「前回のバックアップから n ゲーム増えました」と [今すぐ保存]（共有シートかダウンロードでファイルに保存）・[あとで]（その日はもう出さない）を出す。記録が 0 件のときは「以前のバックアップファイルがあれば読み込みから戻せます」と [読み込みへ]（`settings.html#backup`。バックアップの欄を光らせる）・[閉じる] を出す。それ以外は出さない（詳しくは 6.6） |
| GAMES | CountUp・01・Cricket のカードを同じ大きさで縦に並べる（押すとそのゲームを始める）。カードはゲームごとに色を分け（CountUp 緑・01 青・Cricket 金。`--game-rgb`）、そのゲームの記録のまとめを 3 つ出す（`main.js` の `initMenuSummary()`）：CountUp は平均スコア・平均ラウンドスコア・ゲーム数、01 は上がり率・上がったゲームの平均ダーツ数・ゲーム数（設定はまとめて）、Cricket は平均 MPR・全部クローズできた割合・ゲーム数 |
| UTILITY | Data・Settings・Info への遷移ボタン（横並び） |
| 更新情報 / お知らせ | `news.js` の `INFO_CONTENT` の内容を表示 |

レイアウト（`menu.css`）：ページの高さは画面に固定し、ヘッダーとフッターの間をスクロール領域にする。中身は左列（GAMES、その下に UTILITY）と右列（更新情報、お知らせ）の 2 列。カードはタブレット・PC では左に名前、右に数字の横並び、スマホ（縦・横）では名前の下に数字。

| 端末 | 並び |
| --- | --- |
| タブレット横・PC | 左右 2 列を画面の高さいっぱいに伸ばし、余った高さはゲームのカード（3 等分）と更新情報が使う（更新情報が多い分は欄の中でスクロール） |
| タブレット縦 | 上に GAMES と UTILITY、残りの高さに更新情報とお知らせを左右に並べる |
| スマホ縦 | 縦に順番に並べ、ページをスクロール |
| スマホ横 | 左右 2 列で、ページをスクロール（高さに余裕がある端末はタブレット横と同じく画面の高さに収める） |

<img src="images/menu_phone.jpg" alt="メイン画面（スマホ縦）" width="240">

### 4.2 countup.html（カウントアップ画面）

![カウントアップ画面（タブレット横）](images/countup_tablet.jpg)

カウントアップの画面は、上部のヘッダーと Rounds・Input・Stats の 3 つのエリアで構成される。

| エリア | 内容 |
| --- | --- |
| ヘッダー | 合計スコア、ヘッダーの真ん中に今のラウンド（R1〜R8）の各ダーツの得点（合計スコアと同じ光る数字。色はトリプル＝青・ダブル＝赤・インブル＝金・それ以外は緑、ミスと未入力は薄く。3 投目のあとは次の 1 投目まで入れ終わったラウンド。幅 360px 未満のスマホ縦では出さない。入れた数字をタップするとその 1 投を消し、後ろの投を前に詰める。確定済みのラウンドは消せない）、NEXT GAME ボタン（8 ラウンド終了で押せる） |
| Rounds | 各ラウンド（R1〜R8）の 1 投ごとの得点とラウンド合計 |
| Input | ブルモード表示、Bull / In（インナーブル）/ Miss / 戻る、1〜20 と D（ダブル）・T（トリプル）の入力ボタン。設定で Board にすると、入力ボタンの代わりにダーツボードを表示する（下記）。横向きでボードの左右に幅 120px 以上の空きがあるとき（Rounds / Stats を隠したときなど）は、ボードの横に 4 つのパネルを出す。左上は Awards（このゲームで取ったアワードの数。取ったものは光らせ、取っていないものは薄く。ヒートマップの上に収まるときだけ）、右上はラウンドスコアのグラフ（「Round Score」。終わったラウンドを光る線で結び、最高は金色、途中のラウンドは輪で今の合計）、右下は Stats（PPD・AVG・MAX・DARTS・BULL・IN-BULL）、左下はこのゲームのヒートマップ（「This Game」と投数。レーダー風の画面に、ボード入力で入れた投の位置を光る点で出す。古い投ほど薄く、今のラウンドの投は白く光る点と輪。走査線が 4 秒で 1 周する）を出す |
| Stats | PPD・投げた本数・平均ラウンドスコア・最高ラウンドスコア、ブル数とブル率、インナーブル数と率、獲得アワード、ラウンドスコアのグラフ |

**画面の縦方向の割り付け**

`body.page-countup` を縦並びの flex にし、ヘッダーは中身の高さ（上下 8px の余白）、カラム（`.container`）は残りの高さを全部使う。安全領域（ステータスバー・ホームバー）の余白は、上はヘッダーの padding、下は `body` の padding でそれぞれ 1 回だけ取る。これにより、端末・向き・ホーム画面からの起動かどうかに関係なく、ヘッダーとカラムの間隔が一定（約 14px）になり、カラムの下端も画面内に収まる（`lay_core.css`）。

**スマートフォン縦向き**

<img src="images/countup_phone.jpg" alt="カウントアップ画面（スマホ縦）" width="240">

Rounds エリアと Input エリアが横並びになり、その下に Stats エリアが表示される。Rounds エリアをタップするとエリアが開き、各ダーツのスコアが表示される（`body.round-open`）。Input エリアは消さずに幅 0 まで畳む。

**スマートフォン横向き**

![カウントアップ画面（スマホ横）](images/countup_phone_landscape.jpg)

各エリアが全て横並びになり、Stats エリアがコンパクト表示になる。コンパクト Stats エリアをタップすると Stats エリアが開き、詳細情報が表示される（`body.iphone-stats-open`）。

**ボード形式の入力**

設定画面の Input Style を Board にすると、1〜20 と D / T のボタンの代わりにダーツボード（SVG）を表示し、刺さった場所をタップして入力する（`board_input.js`）。ボードで入れられる Bull・In（ブル）と Miss のボタン、Bull Mode の表示は隠す。戻るボタンは設定画面の Board Undo Button で出したときだけ表示する（初期値は隠す。`main.js` が `body.hide-undo-button` を付ける。`lay_input.css`）。

- タップした位置から点数・S/D/T・ブルを求め、ボタン形式と同じ `addDart()` に渡す（点数計算・アワード判定・保存は共通）。ダブルの外（数字の輪や四隅）は Miss。アウターブルは Bull ボタンと同じくブルモードに従う（FAT 50 / SEPARATE 25）
- 指で押せるよう、ブル・トリプル・ダブルの輪は本物の比率より太く描く（ダブルの外側を 1 として、インブル 0〜0.08、アウターブル〜0.17、内側シングル〜0.52、トリプル〜0.63、外側シングル〜0.89、ダブル〜1。トリプルとダブルは同じ太さ 0.11）
- ボードは入力エリアの縦横の短い方に合わせ、左右は中央・上下は上詰めで描く（`preserveAspectRatio="xMidYMin meet"`。タップ位置の計算もこれに合わせる）
- 今のラウンドのタップ位置に何投目かの番号付きの印を付ける（3 投目のあとは次の 1 投目まで直前のラウンドを表示）。直前の 1 投（例 `T20  60`）を左上に少しのあいだ表示する
- **2 本指で拡大・移動**：ボードの上で 2 本指を広げる・つまむと、指の間の位置を中心に最大 4 倍まで拡大・縮小し、2 本指を動かすと表示範囲が移動する。SVG の `viewBox`（表示する範囲）を変えて行うので、拡大したまま 1 本指でタップしても、その範囲に合わせて正しい位置を判定する。2 本指の操作の直後（0.35 秒）のタップは入力にしない。拡大中は右上に「全体表示」ボタンを出す。拡大中は、ボードの正方形の外（左右・下の余り）にも拡大したボードを描き、ボードを置く場所いっぱいに広げる（`getBoardViewBox(svg)` が余りの分だけ `viewBox` を広げる。正方形の部分の位置と倍率は変わらないので、タップ位置の計算はそのまま）。ボードの横のパネル（Awards・ヒートマップ・グラフ・Stats）はボードの裏（`z-index`）に置くので、拡大したボードの下に隠れる。直前の 1 投の表示と「全体表示」ボタンはボードの上に出す。ボードの上では、ブラウザ自体の拡大・スクロールは止めている（`touch-action: none`、iOS の `gesturestart`）。押している区画は色を少し明るくする（`filter` は iPad の Safari で区画の端が線として残るので使わない）。印と線は拡大しても画面上の大きさが変わらないようにしている（区画の線は `vector-effect: non-scaling-stroke`、印は大きさ・縁取りを倍率で割った SVG の単位で指定）
- 拡大を元に戻すタイミングは設定画面の Board Zoom で選ぶ：Keep（全体表示ボタンを押すまで拡大したまま。初期値）/ Reset Each Round（ラウンドが変わったら自動で全体表示に戻す）
- 横向きでは、ボードが入力エリアの高さいっぱいの大きさになるよう、入力エリアの列の幅をボードの高さに合わせる（`cu_ui.js` の `fitBoardColumn()` が `.container` に `--board-col` を入れ、`lay_input.css` で列の幅に使う）。残りの幅を Rounds / Stats で分ける。3 列のときは画面幅の 42%、2 列のときは 62% を上限にし、それを超えるときはボードが幅に合わせて小さくなる。回転・サイズ変更・表示エリアの切り替えのたびに測り直す
- 横向きで Rounds / Stats を両方隠したとき（Input だけのとき）は、ボードを左に高さいっぱいで大きく出し、戻るボタンを出す設定なら右の列に置く（出さないときはボードを横幅いっぱいに出す）（`lay_input.css`）。Input だけのときは、向きに関係なくエリアのタイトル（Input）を出さない
- スマートフォン縦向きのときは、ボードを横幅いっぱいに出し、その下に Rounds と Stats を左右に並べる（`body.input-board`。`phone.css`）。Rounds をタップすると、ボードと Stats を畳んで Rounds を画面いっぱいに開く

**3 本指スワイプで戻る**

入力方式（ボタン / ボード）に関係なく、カウントアップ画面のどこでも（ヘッダーの上も）3 本指を左（設定画面の Undo Swipe で右にもできる）にスワイプすると、戻るボタンと同じく最後の 1 投を取り消す（`cu_ui.js` の `setupThreeFingerUndo()`。`main.js` の `registerEvents()` で `document` に capture で登録）。指は少しずつずれて置かれるので、3 本そろってから全部離すまでの動き（3 本の中心）が設定した向きへ 50px 以上・横の動きが縦の 1.5 倍より大きいときだけ戻る。Android では 3 本指の操作の途中で OS やブラウザがタッチを打ち切る（`touchcancel`）ことがあるので、そのときもそこまでの動きで判定する。戻ったときは画面中央に「戻る」を少し表示する（確定済みのラウンドで戻れなかったときは出さない）。ボードの上で 2 本指から 3 本指になったときは、拡大の操作をやめて指を置く前の表示に戻す。iPadOS の 3 本指の取り消し操作とぶつかる心配があったが、iPad のホーム画面アプリで 3 本指スワイプをしても OS 側では何も起きないことを確認済み（2026.10.7）

**表示するエリアの選択**

設定画面の Game Panels で Rounds / Stats をそれぞれ隠せる（Input は常に表示）。`main.js` の `applyGamePanelVisibility()` が `body` に `hide-round-area` / `hide-stats-area` を付け、残ったエリアで画面を分け直す（横 3 列の画面は `lay_core.css`、タブレット縦は `tablet.css`、スマホは縦横・ボード入力ごとに `phone.css`）。隠したエリアは開閉（`round-open` / `iphone-stats-open`）も外す。設定画面から戻ったときも反映されるよう、`refreshLayout()`（回転・`pageshow`・画面が再表示されたとき）でも呼ぶ。2026.4 に develop ブランチで作った機能を、2026.10.6 に今の main へ移植した

**開閉のモーション**

縦・横どちらも `cu_ui.js` の `toggleAreaLayout()` で開閉し、同じ動きにそろえている。

1. 切り替え前に各エリアの位置と大きさを測る
2. `body` のクラスを切り替え、切り替え後の位置と大きさを測る
3. Web Animations（`element.animate()`）で、前の位置・大きさから新しい位置・大きさへ 0.3 秒かけて動かす（畳まれるエリアはフェードアウト）
4. 切り替え中は `body.area-animating` が付き、新しく出る中身（各投のスコア・Stats の詳細／コンパクト表示）が少し遅れてふわっと表示される（`phone.css` の `areaContentIn`）
5. 動き終わってから Stats のグラフを描き直す

`element.animate()` が使えないブラウザや、端末で「視差効果を減らす」が有効な場合はアニメーションせずに切り替える。CSS 側でエリアの幅に transition を付けると測定がずれるため付けないこと。

### 4.2.1 01（countup.html?game=01）

01 はカウントアップと同じ画面（`countup.html`）を `?game=01` で開く。HTML・CSS・入力（ボード / ボタン）・戻る・ヘッダーの数字の削除・ボードの横のパネルはカウントアップと共用し、ゲームの種類（`state.js` の `GAME_TYPE`）で違うところだけ切り替える。

- **設定**：点数（301 / 501 / 701 / 901 / 1101 / 1501）、上がり方（Open Out / Double Out / Master Out）、ラウンドの上限（R5 / R10 / R15 / R20）。進行中のゲームがないときは始める前に設定の画面を出す。ヘッダーの設定の表示（例：`501 · Double Out · R15`）を押すと変えられる（投げている途中なら確かめてから、今のゲームは記録せずに始め直す。終わったゲームは記録してから始める）。設定は LocalStorage の `dartsZeroOne` に残し、NEXT GAME では同じ設定で続ける
- **ルール**（`game_01.js`）：
  - 残り点数より多く取る、Double / Master Out で残り 1 にする、上がり方に合わない 1 投で 0 にする → **バスト**。そのラウンドは 0 点で、残りはラウンドの前に戻り、次のラウンドへ進む
  - ちょうど 0 → **上がり**（ゲーム終了）。Double Out はダブル（FAT のブル・インブルを含む。SEPARATE の 25 点のブルは不可）、Master Out はダブルかトリプルで上がる
  - ラウンドの上限まで終わったら上がれなくても終了
  - 1 投ごとの記録（`game.rounds`）はカウントアップと同じ形で持ち、残り・バスト・上がりは毎回そこから計算し直す（`computeZeroOne()`）。次に入れる場所も計算で決める（`syncZeroOnePosition()`）ので、戻る・ヘッダーの数字の削除をしてもずれない
- **表示**：ヘッダーの大きな数字は残り点数。Rounds の右はそのラウンドのあとの残り（バストは BUST、上がりは OUT）。Stats とボードの横の Stats パネルに、今の設定（点数・上がり方・ラウンドが同じ）で終えたゲームの**上がり率**（上がった数 / ゲーム数）と**上がるまでの平均ダーツ数**（ベスト）を出す。バストしたら画面の中央に赤く大きく「BUST」を出し、ヘッダーのラウンドの番号を「R9 · BUST」（赤、数字に線）にする（上がりは「R3 · OUT」で金色）。ゲームが終わったら画面の中央に「OUT · 18 DARTS」（金）か「NO OUT」（赤）を出す
- **集計**：PPD・平均・最高は、バストのラウンドを 0 点として計算する（実際に減らした点 ÷ 投げた本数）。アワードはカウントアップと同じ判定
- データ画面はヘッダーの Count-Up / 01 で切り替える（4.3）。カウントアップの表示（`readDataSessions()`）には 01 の記録を混ぜない

### 4.2.2 クリケット（countup.html?game=cricket）

クリケット（1 人で練習するスタンダードクリケット）も 01 と同じく `countup.html` を `?game=cricket` で開き、画面・入力・戻る・ヘッダーの数字の削除・ボードの横のパネルを共用する（`body` に `game-cricket`）。

- **設定**：ラウンドの上限（R10 / R15 / R20。初期値 R15）。01 と同じ設定の画面を使い、点数・上がり方の欄は隠す。LocalStorage の `dartsCricket` に残す
- **ルール**（`game_cricket.js`）：
  - 狙うのは 20〜15 とブル。シングル 1・ダブル 2・トリプル 3 マーク、アウターブル 1・インナーブル 2 マーク（ブルモードに関係なく）。それ以外の数字・ミスは 0 マーク
  - 3 マークでその数字はクローズ。1 人なので、クローズしたあとのマークは点になる（数字 × マーク。ブルは 1 マーク 25 点）
  - 7 つ全部クローズしたらその 1 投で終わり（そのラウンドの残りの投は無効。`syncPositionFromState()`）。ラウンドの上限まで終わってもクローズできなければそこで終わり
  - **MPR**（1 ラウンドあたりのマーク数）＝ マークの合計 ÷ 投げた本数 × 3。1 人なので入れたマークを全部数える
  - 1 投ごとの記録（`game.rounds`）は同じ形で持ち、マーク・点・クローズは毎回そこから計算し直す（`computeCricket()`）
- **アワード**（1 ラウンドに 1 つ、上ほど優先）：3 in the Black（インブル 3 本）、Hat Trick（ブル 3 本）、3 in the Bed（同じ数字のトリプル 3 本）、White Horse（違う数字のトリプル 3 本）、9〜5 Marks（そのラウンドのマーク数）
- **表示**：
  - ヘッダーの大きな数字は点（クローズのあとに入れたマークの点）。今のラウンドの各ダーツは入った場所（`T20` / `S19` / `BULL` / `IN`。クリケットの数字以外は薄く）、ラウンドの番号の横にそのラウンドのマーク数（全部クローズしたら `CLOSED`）
  - **記入表**：20〜15・BULL の横並びのマス（数字・マークの記号 / ・X・丸に X・クローズのあとの点）。Rounds エリアの上（`#cricketBoard`。7 マス横並び）と、ボードの横のパネルの左上（Awards の代わり。幅が狭いので 20〜17 / 16・15・B の 2 段で大きく）に出す（`createCricketBoardHtml()`）。記号は古い iOS でも同じに見えるよう SVG で描く（マークがまだないマスにも空の SVG を置き、マークが付いてもマスの大きさが変わらないようにする）
  - Rounds の右はそのラウンドのマーク数（`6M`）
  - ボード入力では、クリケットの数字以外の区画と数字を暗く、まだクローズしていない数字（`cricket-open`）は区画の縁を光らせて数字を大きく明るく、クローズした数字はうっすら暗くして数字を灰色にして線を引く（`board_input.js` の区画・数字に `data-num` を付け、`renderCricketBoard()` がクラスを切り替える。画面の向き・大きさの調整でボードを作り直したとき〔`createNumberTable()`〕にも付け直す）
  - ボタン入力では 20〜15 の 6 行だけを、入力エリアの高さいっぱいに大きく出す（ブル・インブル・ミスは上のボタン）
  - Stats：今の設定で終えたゲームの平均 MPR（ベスト）とクローズ率、今のゲームの MPR・マーク・クローズした数・1 ラウンドの最多マーク、ブル・インブル・トリプルの本数と割合、取ったアワード。グラフはラウンドごとのマーク数（縦軸 0〜9）
  - ボードの横のレーダー（This Game）も、狙う数字の区画をうっすら塗り（クローズしたら薄く）、数字を明るく太く、クローズした数字は薄くして線を引き、それ以外の数字は暗くする（`paintRadarHeatmap()` の引数 `cricket`）
  - ボードの横の Stats パネル：MPR・マーク・クローズ・インブル・ブル・トリプル。右上のグラフの見出しは Round Marks
  - ゲームが終わったら画面の中央に「CLOSED · 17 DARTS」（金）か「MPR 2.40」を出す
- データ画面はヘッダーの Cricket で見る（4.3.2）

### 4.3 data.html（データ表示画面）

![データ表示画面 トップ（タブレット横）](images/data_hub_tablet.jpg)

保存されたスコア記録データを表示する画面。

データ画面は「記録」と「分析」をはっきり分ける（2026.10.10）。ゲームの種類（Count-Up / 01 / Cricket）で分けるのは分析（Stats）だけで、記録（トップ・History）は全ゲームをまとめて扱う。

| 画面 | 役割 | ゲームの種類 | 中身 |
| --- | --- | --- | --- |
| トップ | 練習の記録の入口 | まとめて扱う（切り替えは出さない） | 全ゲームのまとめ（ヘッダーの右）、History / Stats のカード、カレンダー、選んだ日のメモとゲーム |
| History | 記録 | 上のボタンで絞り込むだけ（All / Count-Up / 01 / Cricket） | 全ゲームの履歴カードを新しい順に（ページ送り） |
| Stats | 分析 | ヘッダーの切り替えで選ぶ（前回見ていたゲームから） | 選んだゲームの成績。Count-Up はもとの Analysis（ヒートマップ・タグ別の散布図・期間の比較）も続けて出す |

**トップ**（`data_hub.js`）：画面を開くと最初にトップを出す（`body` に `data-hub-open`。この間はふつうの表示 `main.data-container` を隠す）。

- ヘッダーの右に、全ゲームの練習のまとめ（4 つ）：Games・Days（練習した日数）・This Month（今月のゲーム数）・Last Played（`getDataHubSummary()`。`#dataHubHeaderStats`。トップのときだけ出す。スマホは Month・Last の短いラベル）
- **並べ方**：横向き（タブレット・スマホ）とパソコンは左右 2 列（`.data-hub-layout`）。左（`#dataHubSide`）に History / Stats のカードとカレンダー、右（`#dataHubMain`）に選んだ日のメモとゲームを置き、それぞれの中でスクロールする（右をスクロールしても左は動かない。描き直してもスクロール位置は保ち、日付を変えたときだけ右を上に戻す）。縦向きは上から順に並べて画面ごとスクロールし、日付を押すとその日のゲームまで送る（`isDataHubStacked()`）。スマホ横はカードの説明を出さない
- 見る画面のカード（History・Stats の 2 つ）。History は全体のゲーム数とゲームの種類ごとの数、Stats は開いたときに出すゲーム（前回見ていたもの）を出す
- Calendar：全ゲームを練習した日に印を付け、その日のゲーム数を小さく出す（5 ゲーム以上は濃く。今日は白い枠）。練習した日を押すと、その日のメモとゲームを横（縦向きは下）に出す。最初は最後に練習した日を選んでおく（`renderDataHubDay()` / `fillDataHubDay()`。ゲームは History と同じ履歴カードで、見出しはゲームの種類の印だけ。押すと開く。新しい順。選んだ日は濃く光らせる。履歴カードの開閉の見た目は `#sessionsContainer` と同じ指定を `#dataHubDayList` にも当てる）。‹ › で月を切り替え、最初は最後に遊んだ月。下にその月の日数・ゲーム数（`renderDataHubCalendar()`）
- タグの絞り込みはトップには置かない（画面がごちゃつくため。History と Stats の Tag Search に置く）
- Practice（カレンダーの下。`renderDataHubPeriod()`）：今週（月曜はじまり）・今月・今年の**練習量**だけを出す（練習した日数・ゲーム数・ゲームの種類ごとのゲーム数と、前の期間の日数・ゲーム数）。Week / Month / Year で切り替え（最後に選んだものを LocalStorage `dartsDataHubPeriod` に残す）。期間は今日を基準にする（カレンダーで選んだ日には左右されない）。成績（平均や差）はトップには出さず、Stats の Period に出す（トップは記録、Stats は分析）
- その日の割合：メモの下に、その日の全ゲームの Bull / In-Bull / Triple の割合（本数 / 投数と棒。`renderDataHubDayRates()`。1 投ごとの記録があればそこから、ない古い記録はゲームのブル数・トリプル数とラウンド数 × 3 で数える）
- 日別メモ：選んだ日のゲームの上に、その日のメモ（コメント・タグ・セッティングの写真〔小さく出し、押すと画面いっぱいに出す。`openDataHubImage()`〕）と「Memo」ボタン（メモが無ければ「+ Memo」）を出す（`renderDataHubDayNote()`）。ボタンで Day 一覧のときと同じ編集画面（`data_notes.js` の `openDayNoteEditor()`）を開き、保存するとトップを描き直す（`renderDataHub()`）。コメント・タグのある日はカレンダーの右上に黄色の小さな丸（`.has-note`）、写真を保存した日は青い小さな四角（`.has-photo`。メモの印があればその左）。カレンダーの左下に印の説明（Memo / Photo）。タグは Count-Up の Stats のタグ別散布図の色分けに使う
- **セッティング**：メモの下に、その日のチップ・バレル・シャフト・フライトと「Setting」ボタン（なければ「+ Setting」）を出す（`renderDataHubDayGear()`）。ボタンで編集画面（`gear.js` の `openDayGearEditor()`）を開く。今日はまだ投げていなくてもカレンダーで押せる（練習の前にセッティングやメモを入れられる）。記録がまだないときは今日を選んでおく
  - 編集画面：上に前に使ったセッティング（4 つの組み合わせ。最後に使った日が新しい順に 6 つ。押すと下の 4 つに入る）、その下にパーツごとの選択（登録済みのパーツ〔最後に使った順〕から選ぶか「＋ New」で名前を入れると、保存のときに新しいパーツとして登録）。「パーツの管理」で名前の変更と、使った日がないパーツの削除
- **Day / Week / Month / Year のビューは削除した**（2026.10.8 にお休みにし、2026.10.10 に削除。日付はトップのカレンダー、練習量はトップの Practice、成績の推移は Stats の Period、日の比較は Stats の Day Compare、タグは Tag Search で見る）。日別メモの読み書きと編集画面だけ `data_notes.js` に残した
- カードを押すとその画面を開き（`openDataView("history" | "stats")`）、ヘッダーの左上のボタンを「‹ Top」にしてトップに戻れるようにする（`backToDataHub()`。トップでは同じボタンが「‹ Menu」でメインメニューへ）。画面を開くときに履歴を 1 つ足すので、端末・ブラウザの「戻る」でもトップに戻る

![データ表示画面 History（タブレット横）](images/data_tablet.jpg)

**History**（記録。`viewMode = "history"`、`main` に `history-mode`、`body` に `data-history-view`）

- 右の `#rightPanel` だけを 1 列で出す（Stats の `#leftPanel` は出さない）。横向き（タブレット・スマホ）とパソコンでは履歴カードを 2 列に並べる
- 上のボタン（`#historyFilter`）でゲームの種類を絞り込む（`setHistoryFilter()`。All / Count-Up / 01 / Cricket）。その下（`#historyTagFilter`）で日別メモのタグでも絞り込める（Stats の Tag Search と共通。種類の絞り込みと組み合わせる。2 つ以上選ぶと OR / AND）。ヘッダーのゲームの切り替えは出さない
- 下のフッターはページ送りだけ（10 ゲームずつ。`renderHistory()` / `changePage()`）
- **履歴カード**はゲームの種類の色（Count-Up 緑・01 青・Cricket 金。`.history-countup` などの `--badge-rgb`）で縁取り、左端に色の線を引き、左上をうっすら染める。普段は縮小表示（ゲームの種類の印・日時、主な数字 3 つ、ブル数とアワードの要約 1 行）。タップすると全項目（ブル率・トリプル・ラウンドスコアのグラフ・アワード）を表示し、もう一度タップで縮小に戻る。トップの「その日のゲーム」でも共通
- **ゲームの削除**：開いた履歴カードのいちばん下に「Delete」ボタン（`data_loader.js` の `confirmDeleteHistorySession()`）。確認ダイアログ（種類・日時・結果）のあと、種類・終了日時・スコアが同じ記録を消して、開いている画面（トップ / History）を描き直す。元に戻せない（前に書き出したバックアップを読み込むと、そのゲームはまた入る）。その日のメモ・セッティングは消さない

**Stats**（分析。`viewMode = "stats"`、`main` に `analysis-mode`、`body` に `data-stats-view`）

- 左の `#leftPanel` だけを画面幅いっぱいに出す。各欄（Stats・Awards・グラフ・Rating・Period・Heatmap など）は 1 つずつカード（`.data-summary-section` / `.rating-reference`。データのトップのパネルと同じ枠・背景、見出しは小さい大文字のアクセント色）にし、`#leftPanel` のグリッドに並べる。スマホ縦は 1 列、それ以外は 2 列で、グラフ・ヒートマップ・Tag Search など幅のいるものは `.stats-wide` で 1 行を使う（隠れている欄は場所を取らず、`grid-auto-flow: dense` で後ろの半分の欄が空きを詰める）。01・クリケットの `#zeroOneStatsPanel` は `display: contents` で中のカードを同じグリッドに並べる。ヘッダーの切り替え（Count-Up / 01 / Cricket。`data_01.js` の `setDataGameType()`。最後に見ていたゲームは `dartsDataGame` に保存）で中身を入れ替える。ページ送りがないのでフッターは出さない
- Count-Up（`data.js` の `renderStatsView()`）：Stats・Awards、直近 30 ゲームのスコア推移、レーティング目安、続けてヒートマップ（刺さった位置の多いところをボードの図の上に色の濃さで表示。期間 All / 30 Days / 7 Days / Today〔ボタンで選ぶ〕、よく刺さった場所の上位 8 か所の割合、RANGE。下に期間の中の推移の折れ線〔`renderHeatmapTrend()`。RANGE / Bull % / 80% Circle を切り替え。Today はゲームごと、7 Days・30 Days は日ごと、All は週ごと〔直近 30 週まで〕。一番良い点は金色〕）、Tag Search（タグ検索用のカレンダー。下記）、タグ別の散布図（全ゲームのスコアを日付順に点で描き、その日のメモのタグで色分け。タグのボタンで選んだタグの日だけ色付き）、Period Compare（期間 A と B の比較。下記）
- **Period**（`data_period.js` の `renderStatsPeriod()`。Count-Up・01・Cricket のどれでも出す。Count-Up は Rating の隣、01・クリケットは最後）：Week / Month / Year（最後に選んだものを LocalStorage `dartsStatsPeriod` に残す）ごとに、今の期間と前の期間の平均と差（Count-Up は平均 PPD、01 は上がったゲームの平均ダーツ数〔少ないほど良い〕、Cricket は平均 MPR。良くなったら緑）と、直近 12 期間の平均の棒グラフ（今の期間は濃く、一番良い期間は金色。棒の上の数字はゲーム数。縦軸は値の範囲に合わせる）を出す
- **Period Compare**（`data.js` の `drawSelectedRangeChart()`。Count-Up の Stats）：期間 A（緑）と B（青）を日付で選ぶか、ボタン Week（今週と先週）/ Month（今月と先月）/ 30 Days（直近 30 日とその前の 30 日。最初はこれ）で選ぶ。日付を自分で変えるとボタンの選択は外れる。A・B の平均スコア・ゲーム数・練習した日数と A − B の差を並べ、それぞれの期間の 1 日目から数えた日ごとの平均スコアを重ねて描く（練習しなかった日は飛ばしてつなぐ。横軸は上の段が A、下の段が B の日付）
- **Day Compare**（`data.js` の `renderDayCompare()`。Count-Up の Stats の一番下）：練習した日を 2 つ選び（A は最後に練習した日、B はその前の日から）、Games・平均スコア・平均 PPD・ベスト・ブル率・その日のタグを並べ、A − B の差（大きいほど緑）と、その日のゲームのスコアの並びを重ねたグラフ（A 緑・B オレンジ）を出す。もとの Day の詳細の「比較日」を作り直したもの
- **Tag Search**（`data.js` の `renderTagSearch()`）：日別メモのタグのボタン（History と同じ選択。2 つ以上で OR / AND）と、タグ検索用のカレンダー（データのトップのカレンダーとは別。全ゲームの練習した日に印。‹ › で月を切り替え。タグがまだ 1 つもなくてもカレンダーは出し、タグの付け方の案内を添える）。タグを選ぶと、合う日を金色の縁で光らせ、合わない日を薄くし、合う日の一覧（新しい順に 20 日まで。押すとその月を出す）を出す。横に、合う日（Tag Days）とそれ以外の日（Other Days）の成績の比較をゲームの種類ごとに出す（Count-Up は平均 PPD、01 は平均ダーツ数、Cricket は平均 MPR と差。良い方なら緑）。カレンダーの日付は見るだけで押せない（押してもデータのトップには移らない）
- 01（`renderZeroOneData()`）・クリケット（`renderCricketData()`）：`#zeroOneStatsPanel` に出し、Count-Up の欄は隠す（`body` に `data-01`）。中身は「4.2.1」「4.2.2」を参照
- もとの Analysis（2026.4 に develop ブランチで作り、2026.10.6 に main へ移植）は、2026.10.10 に Count-Up の Stats にまとめた。フッターのタブ（Game / Analysis）と設定画面の Data Tabs はなくした

- 縦方向の割り付け：メイン部分（`main.data-container`）は `position: absolute` で「ヘッダーの下端から画面の下端まで」に置き、History・Stats の各パネルの中でスクロールさせる。ヘッダーの高さは CSS 変数 `--data-header-height`（端末ごとの値）で指定し、メイン部分の位置と一致させる。flex で「残りの高さ」を使う形にすると、iPad の Safari で中のグリッドが中身の高さまで伸びてスクロールできなくなるため使わない。安全領域の余白は、上はヘッダーの中、下はフッター（`.footer-bar`）の中で 1 回だけ取る（`lay_data.css`）

<img src="images/data_phone.jpg" alt="データ表示画面（スマホ縦）" width="240">

![データ表示画面 Stats（タブレット横）](images/data_stats_tablet.jpg)

**History を 1 か所に**（`data_loader.js` の `loadSessions()` / `renderHistory()`）：History は Count-Up・01・Cricket の全ゲームを新しい順に 1 本の一覧で出す。カードの中身はゲームごとの形で、見出しはゲームの種類の印だけにする（Count-Up 緑・01 青・Cricket 金。`.history-game-badge`。`createHistoryCardElement()` が「Game n」を置き換える。番号は種類ごとに数えていて全ゲームの一覧では分かりにくいため、2026.10.10 から出さない）。上のボタンで種類を絞り込める（`historyFilter`）。ページ送り（フッターの Prev / Next）は 1 つで、History を開くたびに 1 ページ目から。01 の設定・クリケットのラウンド数での絞り込みは Stats だけにかかる

#### 4.3.1 01 の記録（`data_01.js`）

Stats の画面のヘッダー右の **Count-Up / 01 / Cricket** で切り替える（前回見ていた方を LocalStorage `dartsDataGame` に残す。`data.html?game=01` なら 01 から）。01 のときは `body` に `data-01` を付ける。

レイアウトとデザインはカウントアップの Stats とそろえ、同じ場所に同じ部品で出す。

- **History**：Count-Up・01・Cricket の全ゲームを 1 つの一覧に出す（上の「History を 1 か所に」）。01 のゲームは同じ形のカード（見出し・日時・3 つの数字・押すと開いて Round Scores と Awards。`createZeroOneCardHtml()`）。数字は Out Darts（上がったダーツ数。金）か Left（上がれなかった残り。赤）、PPD、80% Stats。下の要約に設定・上がりナンバー（`OUT D16` / `NO OUT`）・ブルとトリプルの本数と割合。開くと Bull / In / T の割合のバーと、20〜15 のトリプルの本数（Triple。カウントアップのカードと同じ）、そのゲームのヒートマップも出す
- **Stats**：`#zeroOneStatsPanel` に出し、カウントアップの欄は隠す
  - 上の選択で設定（点数・上がり方・ラウンド）ごとに絞る（初めは最後に遊んだ設定。All Settings で全部）
  - Stats（`.data-card`）：Games Played・Finish Rate（上がり率）・Avg Darts（上がったゲームの平均ダーツ数）・Best Darts・Average PPD・Finish Rate (Last 10)（直近 10 ゲームの上がり率）
  - Awards（`.data-card`）
  - Bull / Triple：全投数に対するブル（アウター＋インナー）・インナーブル（金）・トリプル（青）の本数と割合（1 投ごとの記録 `darts` から数える。カウントアップの詳細の Bull Rate と同じ部品。`renderZeroOneHitRates()`）
  - Heatmap（`renderZeroOneHeatmap()` / `drawZeroOneHeatmap()`。カウントアップの Heatmap と同じ部品）：刺さった位置の分布をボードの図に出し、よく刺さった場所の上位 8 か所の割合を並べる。Bull Aim（ブルを狙う場面の投だけ。RANGE の円も重ねる。最初はこれ）/ All Darts（上がりでダブルなどを狙った投も含めた全部）をボタンで切り替える（`data01HeatMode`）。上の設定の絞り込みに合わせる
  - RANGE（目安。Heatmap のカードの中）：カウントアップの Stats のヒートマップと同じ出し方（位置から・ブル率から・8 割の円）。01 は上がりでダブルなどを狙うので、80% スタッツと同じ範囲（最初の点数の 80% を減らしたラウンドまで＝ブルを狙う場面）の投だけで出す（`getZeroOne80Darts()`。Bull Aim / All Darts の切り替えでは変わらない）。履歴カードのヒートマップ（`createSessionHeatmapHtml(session, true, getZeroOne80Points(session))`）とゲーム画面のレーダー（cu_ui.js の `getZeroOneBullPhasePoints()`）も同じ範囲で RANGE を出す
  - Daily Range：直近 10 日の、日ごとの RANGE の平均（ゲームごとの RANGE の平均。`getAverageRange()` を使うので、ブルモードがセパレートのゲームと位置の記録がないゲームは含めない）を棒で出す（`renderZeroOneDailyRange()`）
  - Darts to Finish：直近 30 ゲームの上がるまでのダーツ数の推移（最少は金色）。上がれなかったゲームは上の段に赤い ×
  - レーティング参考値（カウントアップと同じカード）：直近 30 ゲームの **80% スタッツ**（1 ゲームごとに、最初の点数の 80% を減らしたラウンドまでの 1 ラウンドの平均点。バストは 0 点）の平均を PPR として出し、PPD（÷ 3）を `rating.js` の換算表で DARTSLIVE / PHOENIX の目安にする（`getZeroOneStats80()` / `renderZeroOneRating()`）
  - Finish Numbers：上がったゲームの最後の 1 投（`darts` の最後の記録）の場所ごとの割合（上位 10 か所。バーの長さは全体に対する割合。`renderZeroOneFinishNumbers()`）
- Stats を見ているときに切り替えると、`renderStatsView()` で選んだゲームの成績を描き直す（トップ・History はゲームの種類に関係ないので何もしない）

#### 4.3.2 クリケットの記録（`data_cricket.js`）

ヘッダー右の **Cricket** で切り替える（`data.html?game=cricket` ならクリケットから）。01 と同じ仕組みで、`body` に `data-01` と `data-cricket` を付け、同じ場所に同じ部品で出す（切り替えは `data_01.js` の `setDataGameType()`。グラフの描き直しもクリケット用に切り替える）。

- **History**：全ゲームの一覧の中で、クリケットのゲームは次のカード（`createCricketCardHtml()`）：カード（MPR・Marks・Close Darts〔全部クローズしたダーツ数。金〕か Close〔クローズした数 n/7。赤〕）、要約（ラウンド数・クローズ・点・ブルとトリプル）。開くと Bull / In / T の割合のバー、20〜15 のトリプルの本数、アワード、ラウンドごとのマーク数のグラフ（縦軸 0〜9。`createRoundChartHtml(scores, 9)`）、そのゲームのヒートマップ
- **Stats**：`#zeroOneStatsPanel` に出す
  - 上の選択でラウンドの上限（R10 / R15 / R20）ごとに絞る（All Rounds で全部）
  - Stats：Games Played・Average MPR・Best MPR・Close Rate（全部クローズできた割合）・Avg / Best Darts to Close・MPR (Last 10)
  - Awards：クリケットのアワード（`DATA_CRICKET_AWARD_LABELS`）
  - Bull / Triple（01 と同じ `renderZeroOneHitRates()`）
  - MPR Trend：直近 30 ゲームの MPR の推移（全部クローズしたゲームは緑、できなかったゲームは赤、最高は金）
  - レーティング参考値：直近 30 ゲームの平均 MPR を `rating.js` の `DARTSLIVE_MPR_TABLE`（RT 2 が 1.30 で 0.20 ごと、RT 18 が 4.50）に当てた DARTSLIVE の目安（`calcDartsLiveRTFromMpr()`）。1 人の練習なので相手がいるときより高めに出る
  - Marks by Number：20〜15・BULL それぞれで取ったマーク数の割合

### 4.4 settings.html（設定画面）

![設定画面](images/settings_tablet.jpg)

横向き（タブレット・スマホ）とパソコンは左右 2 列（`.settings-col`）。左に Layout Preview・Game、右に Display・データ保存状況・バックアップを置き、列ごとに上に詰める（片方の列が長くても、もう片方に隙間ができない）。縦向きは列の枠をなくし（`display: contents`）、`order` で Preview → Display → Game → 保存状況 → バックアップの順に 1 列で並べる

| 区分 | 項目 | 内容 |
| --- | --- | --- |
| GAME | Input Style | カウントアップの入力形式。Board（ダーツボード、値 `board`。初期値）と Buttons（1〜20 と D / T のボタン、値 `buttons`）の切り替え。進行中のゲームはそのまま |
| GAME | Bull Mode | FAT（アウター 50 / インナー 50、値 `fat`）と SEPARATE（アウター 25 / インナー 50、値 `double`）の切り替え。変更すると進行中のゲームはリセットされる |
| GAME | Board Zoom | ボード入力で 2 本指で拡大したとき、いつ全体表示に戻すか。Keep（値 `manual`。全体表示ボタンで戻す）/ Reset Each Round（値 `round`。ラウンドが変わったら戻す） |
| GAME | Board Undo Button | ボード入力のときに戻るボタンを表示するか（`boardUndoButton`。初期値は表示しない） |
| GAME | Undo Swipe | 3 本指スワイプで戻るときの向き。Left（値 `left`。初期値）/ Right（値 `right`） |
| GAME | Rounds | 8 / 10 / 15 を選べるが保存されず、ゲームは 8 ラウンド固定。01・クリケット実装時に調整予定 |
| DISPLAY | Screen Orientation | 画面の向きの固定（Free / Portrait Lock / Landscape Lock）。ブラウザによっては効かない |
| DISPLAY | Game Panels | カウントアップ画面に表示するエリア（Rounds / Stats）。Input は常に表示 |
| データ保存状況 | — | 保存ゲーム数、保存先（IndexedDB / LocalStorage）、使用容量・上限の概算 |
| データのバックアップ | 書き出し / 読み込み | ゲームの記録と日別メモを JSON ファイルに書き出す・読み込む（詳細は 6.6）。下に最後にバックアップした日時とゲーム数、ブラウザによる自動削除から保護されているか（`navigator.storage.persisted()`）を出す |
| データのバックアップ | Backup Reminder | メニュー画面でバックアップを勧める頻度（`backupReminder`）：1 日ごと（`daily`。初期値）/ 7 日ごと（`weekly`）/ お知らせしない（`off`）。前の版の `often` / `rarely` は `daily` / `weekly` として読む |

- Layout Preview：いちばん上に、カウントアップ画面（横・縦）の簡単な図を出す（`settings.js` の `renderLayoutPreview()`）。Input Style・Board Undo Button・Game Panels を変えるとすぐ描き直し、変わった図を少し光らせる。Input だけ・ボード・戻るボタンなしのときは、横向きの図にボードの四隅のパネルも描く。並び順は Layout Preview → Display（図が変わる Game Panels）→ Game → データ保存状況 → バックアップ。横向きは左の列に Layout Preview と、その下に Game、右の列に Display と、その下にデータ保存状況・バックアップを置き、プレビューと Display を横に並べる（`.display-panel` / `.game-panel` の `grid-row`）。実際の配置の目安（端末の大きさで少し変わる）
- レイアウト：ヘッダーの下（`main.settings-container`）を画面幅いっぱいのスクロール領域にし、中身は左右の余白で中央に寄せる（`body` は `base.css` でスクロール禁止のため）。横向きは 4 つの欄を 2 列 × 2 段（iPad 横ならスクロールなしで全部見える）、縦向きは 1 列（タブレットは最大 640px、それ以外は最大 560px）。スタイルは `settings.html` 内の `<style>` に書いている

### 4.5 news.html（お知らせ画面）

「すべて / 更新情報 / お知らせ / 更新予定」のタブで切り替えて表示する。ページの高さは画面に固定し、タイトルの下（`main.info-container`）だけをスクロールさせる（ページの高さを中身に合わせると、背景のグラデーションが中身の下端で切れて繰り返し表示されるため。`news.css`）。タブはスクロールしても上に残す（`.info-tabs` に `position: sticky`。下を流れる一覧が透けないよう欄と同じ色の背景を付ける。狭い画面も横 1 列）。内容は `js/ui/news.js` の `INFO_CONTENT` に直接書かれており、メイン画面のブロックと共通である。

### 4.6 practice.html（練習画面）

始める・終える・保存するの操作がない練習モード（`js/practice/practice.js`、`lay_practice.css`）。家でふらっと投げた分も記録が貯まるようにするためのもの。1 投ごとにすぐ保存し、日付（投げた時刻の日）で自動的に区切る。途中で閉じても記録は残る。

- **導線**（2027.1.1 から）：練習が 7 つに増えたので、メイン画面からは Free Throw・Training・Pro Test の 3 つだけにし、残りは Training にまとめる
  - **Training**（`?mode=hub`。`renderPracticeHub()`）：Bull / Target / Checkout / Shoot Out / Cricket CU をグループ（基礎練習：Bull・Target / 上がり：Checkout / 実戦形式：Shoot Out・Cricket CU）ごとにカードで並べる。カードには何を鍛えるかの一言と、今日の量（投数かゲーム数）と代表の数字（ブル率・ヒット率・最高記録）。横向きはグループを横に 3 列、縦向きは縦に積む
  - ヘッダー：左の戻るは、Training の中の練習なら「‹ Training」（Training へ）、それ以外は「‹ Menu」（メニューへ）。真ん中は今のモードの名前。右は Free Throw / Training / Pro Test の切り替え（Training の中の練習のときは Training が光る）
  - **設定のポップアップ**：モードごとの設定は練習の画面に置かず、Today の行の「⚙ Settings」から開くポップアップ（`#practiceSettings`）にまとめる。Done・外を押す・Esc で閉じる。設定のないモード（Free Throw・Shoot Out・Cricket CU・Training）ではボタンを出さない
    - Bull・Target：入力のしかた（Buttons / Board。すぐ切り替わる）
    - Target：ターゲットの選び方（すぐ切り替わる。今日の成績はターゲットごと）
    - Checkout：アウト方式・ルール（挑戦の途中で変えると確かめてから新しい挑戦）・ヒント（すぐ切り替わる）
    - Pro Test：区分・Exam / Drill・Drill の種目・Exam のやり直し（投げている途中なら確かめてから新しいゲーム）
    - 項目ごとに、変えたときにすぐ効くのか新しく始めるのかを書いておく
  - 左（縦向きは上）の欄は、中身（`.practice-side-body`）だけをスクロールさせ、Undo はいつも下に見える（中身と重ならない）
  - スマホ縦の Pro Test は、進み具合・合格率・数字が上の欄に全部収まるよう詰める：進み具合は横 1 列のタイル、合格率は 1 行（`.protest-rates-line`。`renderProTest()` がスマホ縦のときだけ出す）、決まりの説明（設定のポップアップの中にもある）・Recent・数字の下の説明は出さない。上の欄の高さは中身に合わせ、残りをボードが使う
- **モード**（`?mode=free` / `?mode=bull` / `?mode=target` / `?mode=checkout` / `?mode=shootout` / `?mode=crcu` / `?mode=protest` / `?mode=hub`。最後に選んだモードは LocalStorage `dartsPracticeMode`）
  - **フリースロー**：狙いを決めずにボード入力で刺さった位置を記録する。今日の投数・ブル数・インブル数を出す
  - **ブル練**：インブル / アウターブル / 外れ の大きな 3 ボタン（遠くから・片手で・見なくても押せるよう、入力の場所いっぱいに大きく）。Buttons / Board で切り替えられる（初期値は Board。`dartsPracticeBullInput`。ターゲット練習と共通）。投数・ブル率（全投）・インブル率（全投）・ブル内イン率（インブル ÷ ブル）・連続ブル（今と今日の最高）を出す
  - **ターゲット練習**：狙う数字を決めて投げる。選び方は 2 つ（LocalStorage `dartsPracticeTarget` に残す）
    - Cricket：20 / 19 / 18 / 17 / 16 / 15 / Bull。Fixed（選んだ数字のまま）/ Order（3 投ごとに 20→15→Bull→20 の順に進む）/ Random（3 投ごとにほかの数字へ）。Undo でラウンドの初めまで戻すと数字も戻る
    - Number：1〜20・Bull とリングの指定（Any / Single / Double / Triple。Bull は Any / In-Bull）。上がり目のダブル練習などに使う
    - 入力はボタン（Triple / Double / Single / Miss。Bull は In-Bull / Outer Bull / Miss）かボード。ボードは今のターゲット以外を暗くする（リングの指定があればそのリングだけ明るく。`updatePracticeBoardTarget()`）
    - 入力の上に今の狙い（20・D16 など。Order / Random は次の数字まで何投か）。今のターゲットの今日の投数・ヒット率・トリプル率・ダブル率（Bull はインブル率）・3 投あたりのマーク数を出す（ほかのターゲットとは混ぜない）
    - ヒット：リングの指定がなければ狙った数字のどこか、指定があればそのリングだけ。マーク：シングル 1・ダブル 2・トリプル 3（Bull はアウター 1・インナー 2）。ヒット率の分母はそのターゲットを狙った投げだけ
  - **上がり目チャレンジ**（計算は `practice_checkout.js`）：出題された残り点数を 3 投以内に上がれたら次の数字へ。何回続けて上がれるかを競う。3 投で上がれない・バストで失敗。ルールは Sudden（初期値。1 回の失敗で終わり、何回続けて上がれるか）と 3 Lives（3 回まで失敗でき、失敗しても次の数字へ。3 回失敗するまでに何問上がれるか。ライフは ♥ で表示）。出題の段は上がった数で決まる
    - 入力はボードだけ。上がり・バストは 01（`isZeroOneBust()`）と同じ決まり（Double Out はダブル、Master Out はダブルかトリプル、FAT のブル 50 はダブル扱い。Double / Master は残り 1 もバスト）
    - アウト方式は Open / Master / Double（初期値 Master Out。JAPAN・DARTSLIVE などで主流のため）。01 の設定とは別に覚える。挑戦の途中で変えると、確かめてから新しい挑戦にする
    - 出題：連続成功 5 回ごとに 1 段上がる（`getCheckoutStage()`）。段 1 は 1 本で上がれる数字、段 2 は 60 まで、段 3〜5 はアウト方式ごとの範囲（Double：61〜100・101〜130・131〜170 / Master・Open：61〜110・111〜150・151〜180）。段の中では、上がり方が少ない・1 本目のトリプルを外してシングルになると残りの本数で上がれない数字（難しさ `getCheckoutDifficulty()`）を、段の終わり・段が上がるほど多めに出す。上がれない数字（Double Out の 159・162・163・165・166・168・169 と 171 以上など）はアウト方式ごとに計算して出さない。直前の 6 問と同じ数字は避ける
    - ヒント（ON / OFF）：今の残りと残りの本数で、よく使われる上がり方を 1 つ出す（`getCheckoutRoutes()`。本数が少ない → D20・D16・D18 などよく使うダブルで上がる → 途中は T20〜T15・ブル・シングル。例：41 は S9 → D16、81 は T15 → D18）。1 度でもヒントを出した挑戦は、最高記録を「ヒントあり」に分ける
    - 入力の上に残り点数・残りの本数（●）・出題（途中で変わったとき）・ヒント。左に今の連続回数・最高記録（このアウト方式・ヒントの有無）・段、直前の問題ごとの結果（✓ / ✗）。終わったらボードの上に結果（BUST / NO OUT・連続回数・新記録）と「もう一度」
    - Undo は今の問題で投げた分だけ戻せる。上がったら、その問題の投げはもう戻せない（成功を取り消せないように）。失敗した直後は入力ミスの救済として、次の問題を投げるまでその問題の投げを戻せる（終わった直後なら挑戦の続きに戻る）。挑戦の途中で閉じても、開き直すと続きから（LocalStorage `dartsPracticeCheckout` に今の挑戦の出題の並びを残す）
  - **シュートアウト・クリケットカウントアップ**（計算は `practice_games.js`）：プロテスト（JAPAN の実技）の種目の練習。8 ラウンド × 3 投（24 投）で 1 ゲーム。入力はボードだけ。24 投投げたらボードの上に結果（点・マーク、JAPAN / LADIES の合格ラインまであと何点か、新記録）と「もう一度」。途中で閉じても、開き直すと続きから（LocalStorage `dartsPracticeGames` に今のゲームの id）
    - シュートアウト：1〜20・ブルの 21 エリア。まだ開いていないエリアに入ると「入った点 × 開いたエリアの数（その 1 投を含む）」、開いたエリアは 0 点。21 エリアを全部開けたら残りはブルチャレンジ（ブルに入るたびに × 21）。ブルの点は設定の Bull Mode（FAT は 50）。ボードは開いたエリアを暗くし、左に 21 エリアの開き具合、入力の上に次の倍率。合格ラインは JAPAN 5,500 点・LADIES 4,500 点
    - クリケットカウントアップ：ラウンドごとに 20→19→18→17→16→15→ブルを狙い、指定の数字に入った分だけマーク（S 1・D 2・T 3、アウターブル 1・インブル 2）。最後の 8 ラウンド目は 15〜20・ブルのどれでもよい（DARTSLIVE の実機の決まりは未確認。ほかのアプリの決まりに合わせた）。スタッツ = マーク ÷ 8。ボードは今のラウンドの狙いだけ明るく、左にラウンドごとの狙いとマーク。合格ラインは JAPAN 41 マーク（スタッツ 5.1）・LADIES 28 マーク（スタッツ 3.5）
    - プロテストの基準は年度で変わることがあるので、画面とデータ画面に確認した時期（`PRO_TEST_CHECKED`）を出す。Undo は今のラウンドの分だけ（24 投目を投げた直後は戻せる）
  - **プロテストモード**（Pro Test。計算は `practice_protest.js`、画面は `practice_protest_ui.js`）：区分ごとの実技を再現する。区分・進め方・今の Exam・今のゲームは LocalStorage `dartsProTest` に残し、途中で閉じても続きから
    - 区分：JAPAN（SHOOT OUT 5,500 点 / 701・Separate Bull・Master Out を 7 ラウンド以内 / CRICKET COUNT UP 41 マーク）、JAPAN LADIES（4,500 点 / 501・FAT Bull・Master Out を 6 ラウンド以内 / 28 マーク）、PERFECT 男子（501・Separate Bull・Double Out〔インブル可〕を 8 ラウンド以内）、PERFECT 女子（501・FAT Bull・Master Out を 8 ラウンド以内）。基準は 2026 年 12 月に確認したもの（PERFECT は公式の表を直接は確認できていない）。区分は `PRO_TEST_DIVISIONS` だけ直す
    - Exam（本番の流れ）：JAPAN 系は SHOOT OUT に合格してから、01 と CRICKET COUNT UP を 2 回ずつ合格（順は自由。投げる前なら次の種目を選び直せる）。何回挑戦してもよく、種目ごとの挑戦の回数を出す。PERFECT は 501 を 5 レグ、1 レグでも達成したら合格・5 レグ達成なしで不合格。左に進み具合、ゲームを終えるとボードの上に PASS / FAIL・基準との差・次の種目、Exam を終えると合格 / 不合格
    - Drill（種目の練習）：区分の種目を 1 つ選んで繰り返す
    - 合格率（Pass Rate）：左に区分の種目ごとの合格率（Exam と Drill の両方の、最後まで投げたゲーム。合格 / ゲーム数）、PERFECT は Exam（5 レグ）の合格率も（`getProTestPassRates()`）。ゲームの結果にもその種目の合格率を出す。挑戦の回数に制限はない（本番も何回でも受けられる）
    - 点は区分・種目のブルの決まりで付け直す（`getProTestScore()`。シュートアウトはいつも 25 / 50、01 は区分の決まり。設定の Bull Mode は使わない）。01 はバストしたらそのラウンドの初めの残りに戻り、そのラウンドは終わり（`computeProTestZeroOne()`。上がり・バストの決まりは上がり目チャレンジと同じ `isCheckoutBust()`）
    - 投げている途中に区分・進め方・種目を変えると確かめてから新しいゲームにする。Undo は今のラウンドの分だけ（01 はバストでラウンドが変わる）
- 直前の投げ（今日のこのモードの 12 投）と Undo（今投げているラウンド〔3 投〕の分だけ戻せる。ラウンドを投げ終えても次の 1 投までは戻せ、次のラウンドに入ったら前のラウンドは戻せない。ターゲットが変わったら新しいラウンド。`practiceUndoRound` に今のラウンドの投げの時刻を持ち、保存はしないので開き直したら戻せない）。ボード入力のときは直前の 3 投に印を付ける
- **ボード入力**は `board_input.js` をそのまま使う。タップの結果は `onBoardHit()`（練習画面で定義）が受け取り、印は `getBoardMarkerDarts()` から出す（どちらもゲーム画面にはないので、ゲーム画面は今までどおり `addDart()` と今のラウンドの印）
- **Wake Lock**：練習画面を開いている間は画面が消えないようにする（`navigator.wakeLock.request("screen")`。ほかのアプリに切り替えると外れるので、戻ったら取り直す。使えないブラウザでは何もしない）
- 入口：メイン画面の Practice（Free Throw〔緑。今日の投数〕・Pro Test〔金。合格した Exam があれば回数と区分〕・Training Menu ›〔青紫。名前の下に中身の Bull · Target · Checkout · Shoot Out · Cricket CU〕の順。横に 3 つ、スマホ縦は Free Throw と Pro Test を並べて Training はその下に横いっぱい、スマホ横は右の列に縦に 3 つ）、サイドメニューの Practice（同じ 3 つ。Training の中の練習のときは Training に印）、Android のホーム画面のアイコンの長押し（`manifest.json` の `shortcuts`：Free Throw / Training / Pro Test。iPad / iPhone は非対応）
- データ画面：トップのカレンダーで練習した日の下に緑の線（ゲームがない日も押せる）、選んだ日に練習の記録（ブル練のブル率など）。Stats の Practice にブル練の成績・日ごとの推移・最近の日の一覧、ターゲット練習のターゲットごとの表（投数・ヒット率・トリプル率・ダブル率・3 投あたりのマーク。10 投以上でヒット率がいちばん低いターゲットに「苦手」）、上がり目チャレンジのアウト方式・ルールごとの最高記録（ヒントあり・なし別）・段ごとの成功率・苦手な上がり目（2 回以上出て失敗のある数字）、シュートアウト・クリケットカウントアップの終えたゲームの数・最高・平均・合格ラインを超えた回数と最近のゲーム、プロテストモードの区分ごとの Exam の回数・合格率と種目ごとの回数・合格率・最高、フリースローのヒートマップ（`data_practice.js`。記録のないモードの欄は出さない）。フリースローは狙いが分からないので、ブル練の数字には混ぜない

## 5. ディレクトリ構成

```
darts-practice/
├── index.html / countup.html / data.html / settings.html / news.html / practice.html
├── manifest.json        PWA マニフェスト
├── sw.js                Service Worker
├── icon-192.png / icon-512.png
├── css/
│   ├── base.css / theme.css / menu.css / news.css
│   ├── layout/          lay_*.css
│   └── responsive/      phone.css / tablet.css / desktop.css
├── js/
│   ├── core/            state.js / core.js / storage.js
│   ├── init/            main.js
│   ├── game/            game_core.js / game_countup.js / game_01.js / game_cricket.js / cu_ui.js / board_input.js / stats.js
│   ├── data/            data_loader.js / data_notes.js / gear.js / data.js / rating.js / heatmap.js / data_01.js / data_cricket.js / data_period.js / data_hub.js / data_practice.js
│   ├── practice/        practice_stats.js / practice.js
│   └── ui/              chart.js / settings.js / news.js / backup_ui.js
└── docs/                本設計書と画面画像
```

### 5.1 CSS

| 区分 | ファイル | 内容 |
| --- | --- | --- |
| ベース | `base.css` | 全体のベースとなる設定 |
| ベース | `theme.css` | 色などのデザイン（CSS 変数 `--accent` など） |
| レイアウト | `layout/lay_core.css` | ゲーム画面のレイアウトの基礎 |
| レイアウト | `layout/lay_header.css` | ゲーム画面のヘッダー |
| レイアウト | `layout/lay_round.css` | ゲーム画面の Rounds エリア |
| レイアウト | `layout/lay_input.css` | ゲーム画面の Input エリア |
| レイアウト | `layout/lay_stats.css` | ゲーム画面の Stats エリア |
| レイアウト | `layout/lay_menu.css` | サイドメニュー |
| レイアウト | `layout/lay_practice.css` | 練習画面（practice.html） |
| レイアウト | `layout/lay_cricket.css` | クリケットだけで使うもの（記入表・ボードの暗転・ボタン入力の並び。`.cricket-only` / `.no-cricket` / `.config-only`） |
| レイアウト | `layout/lay_data.css` | データ表示画面 |
| レスポンシブ | `responsive/phone.css` | スマートフォンのレイアウト |
| レスポンシブ | `responsive/tablet.css` | タブレットのレイアウト |
| レスポンシブ | `responsive/desktop.css` | デスクトップのレイアウト |
| 画面別 | `menu.css` | メイン画面 |
| 画面別 | `news.css` | お知らせ画面・メイン画面のお知らせブロック |

端末の切り替えはメディアクエリではなく、`core.js` の `detectDevice()` が `body` に付けるクラスで行う。

| クラス | 条件 |
| --- | --- |
| `phone` | iPhone、または幅 1500px 未満の Android |
| `tablet` | iPad、幅 1500px 以上の Android、またはその他で幅 1600px 未満 |
| `desktop` | 上記以外 |
| `portrait` / `landscape` | 高さ > 幅なら `portrait` |

### 5.2 JavaScript

ES Modules は使わず、各 HTML が `<script defer>` で順に読み込む。関数・変数はすべてグローバルである。読み込み順は `core/`（state → core → storage）→ 画面ごとの JS → 最後に `init/main.js` とする。

| 画面 | 読み込む JS（core / main 以外） |
| --- | --- |
| index.html | core/backup.js、ui/backup_ui.js、ui/news.js |
| countup.html（保存できなかったときの警告とバックアップ） | core/backup.js、ui/backup_ui.js |
| countup.html | game/*（stats → game_core → game_01 → game_cricket → game_countup → board_input）、data/heatmap.js、game/cu_ui.js、ui/chart.js、ui/settings.js |
| data.html | game/stats.js（アワード判定）、data/*（data_loader → data_notes → rating → data → heatmap → data_01 → data_cricket → data_period → data_hub） |
| settings.html | core/backup.js、ui/backup_ui.js、game/*、ui/settings.js |
| news.html | ui/news.js |

#### core/state.js

グローバル変数・定数を定義する。関数は含まないものとする。

| 名前 | 内容 |
| --- | --- |
| `TOTAL_ROUNDS` | ラウンド数（8） |
| `MAX_SCORE` | 1 ラウンドの最大スコア（180） |
| `bullMode` | ブルモード（`"fat"` / `"double"`） |
| `inputMode` | 入力形式（`"board"`〔初期値〕 / `"buttons"`） |
| `boardZoomReset` | ボードの拡大を戻すタイミング（`"manual"` / `"round"`） |
| `boardSize` | ボードの大きさ（`"soft"` 15.5 インチ〔初期値〕 / `"steel"` 13.2 インチ）。RANGE を mm で出すときに使う |
| `boardColor` | ボード入力のボードの色（`"live"` DARTSLIVE のボードの色〔初期値。シングルは黒と白、ダブル・トリプルは赤と青、アウターブルは赤、インナーブルは黒〕 / `"phoenix"` シングルは黒とクリーム、ダブル・トリプルは赤と緑、アウターブルは赤、インナーブルは黒）。`main.js` の `applyBoardColor()` が `body` に `board-color-phoenix` を付け、`lay_input.css` で色を変える。`boardSize` が `"steel"` のときは Board Color に関係なくスティール用の色（Phoenix の色で、インナーブル赤・アウターブル緑。`board-color-phoenix` と `board-color-steel` を付ける）にし、設定画面の Board Color は選べなくして案内を出す（`updateBoardColorAvailability()`）。設定画面のプレビューの図も同じ色にする。データ画面のヒートマップの図の色は変えない |
| `undoSwipeDirection` | 3 本指スワイプで戻る向き（`"left"` / `"right"`） |
| `lockedRound` | Undo で戻れない確定済みラウンド |
| `game` | ゲーム状態 `{ rounds, currentRound, currentDart }` |

#### core/core.js

全画面共通の関数。

| 関数 | 内容 |
| --- | --- |
| `detectDevice()` | 端末種別と向きを判定し、`body` にクラスを付ける |
| `refreshLayout()` | 画面回転やリサイズ時にレイアウトを再設定する |
| `renderSideMenu()` / `SIDE_MENU_GROUPS` / `getCurrentPageName()` | サイドメニューの中身を作る（全画面共通）。今いる画面のボタンに `.current` を付け、`page` を指定したグループ（This Game）はその画面だけに出す。操作のボタン（Reset Game）は `data-action` の関数を呼ぶ |
| `fitViewportHeight()` / `refitViewportHeightSoon()` | Android だけ、`html` の高さを `window.innerHeight` に合わせる（端末の「戻る」でキャッシュから表示したときなどに、`height: 100%` が古い高さのまま残って画面の下に空白ができることがあるため）。`refreshLayout()`・`visualViewport` の resize で合わせ、`pageshow` と画面に戻ったときは 0.1 / 0.4 / 1 秒後にも合わせ直す |

#### core/storage.js

データの保存と読み込み。ビジネスロジックは含まないものとする。

| 関数 | 内容 |
| --- | --- |
| `initSessionsStorage()` | 保存先（IndexedDB / LocalStorage）を決め、履歴をメモリに読み込む。旧形式からの移行も行う |
| `readSessions()` / `writeSessions()` | ゲーム履歴の読み込み・保存（書き込みはキューで順番に実行）。IndexedDB に書けなければ LocalStorage に書き（`writeCompactSessionsToLocalStorage()`）、そこも書けなければ `window` に `darts:save-failed` を送る（`notifySessionsSaveFailed()`。画面の警告は `backup_ui.js` の `showSaveFailedWarning()`。storage.js は画面を直接さわらない） |
| `getSessionsStorageBackend()` | 現在の保存先を返す |
| `saveGame()` / `loadGame()` | 進行中のゲーム状態の保存・読み込み |
| `saveSession()` | 終了したゲームを履歴に追加する |
| `normalizeSessionForApp()` | 履歴 1 件をアプリ内の形式に整える（欠損値の補完） |
| `serializeSessionForStorage()` / `deserializeSessionFromStorage()` | 保存用の短縮形式との相互変換 |

#### core/backup.js

バックアップの書き出し・読み込み。画面操作は含まない（UI は `ui/settings.js`）。

| 関数 | 内容 |
| --- | --- |
| `createBackupData()` | ゲームの記録と日別メモからバックアップ用のデータを作る |
| `getBackupFileName()` | ファイル名（`darts-practice-backup-YYYYMMDD-HHMM.json`）を作る |
| `parseBackupText(text)` | ファイルの中身を読み、このアプリのバックアップか確認する |
| `planBackupImport(data)` | 追加するゲーム・更新する日別メモを見積もる（まだ保存しない） |
| `applyBackupImport(plan)` | 見積もりどおりに保存する |

#### init/main.js

初期化処理とイベント登録の統括。

| 関数 | 内容 |
| --- | --- |
| `initApp()` | アプリの初期化（SW 登録、保存領域の準備、端末判定、ゲーム初期化など） |
| `registerEvents()` | サイドメニュー、NEXT GAME、スマホでのエリア開閉などのイベントを登録する |
| `setupSideMenu()` / `setSideMenuOpen(open)` | サイドメニューの開閉（右端の帯のタップ・右端 48px 以内（Android は 96px）からのスワイプ。スワイプ中は指に合わせて動かす） |
| `setupEdgeSwipeGuard()` | 画面の左右の端から触れたときに、ブラウザの「端からスワイプして戻る・進む」を止める |
| `registerServiceWorker()` | Service Worker を登録する |
| `applyOrientationPreference()` | 設定に従って画面の向きを固定・解除する |
| `applyGamePanelVisibility()` | 設定の Game Panels に従って、カウントアップ画面の Rounds / Stats を隠す（`body.hide-round-area` / `hide-stats-area`）。ボード入力の戻るボタンの表示（`body.hide-undo-button`）もここで切り替える |
| `initMenuSummary()` | メイン画面のサマリー（平均スコアなど）を表示する |

#### game/game_core.js

ゲーム画面共通のロジック。UI 生成に関わる関数は含まないものとする。

| 関数 | 内容 |
| --- | --- |
| `updateNextGameButton()` | NEXT GAME ボタンの有効・無効を更新する |
| `nextGame()` | 履歴を保存して次のゲームを始める |
| `undoDart()` | 最後のダーツの入力を取り消す（確定済みラウンドには戻れない） |
| `deleteDart(roundIndex, dartIndex)` | 今のラウンドの 1 投だけを消して後ろの投を前に詰める（ヘッダーの数字のタップ。確定済みラウンドは消せない） |
| `isGameComplete()` | 全ラウンド入力済みかを判定する（01・クリケットは上がり・全部クローズか、上限のラウンドまで終わったか） |
| `hasRoundState()` / `computeRoundState()` / `syncGamePosition()` | 01・クリケット（ラウンドの途中で終わるゲーム）か / そのゲームのラウンドごとの状態 / 次に入れる場所の決め直し |
| `syncPositionFromState(state)` | ラウンドごとの状態（`{ thrown, closed, finished }`）から次に入れる場所を決め直す（01・クリケット共通。終わったラウンドの残りの枠と、ゲームが終わったあとのラウンドは空にする） |
| `forceResetGame()` | 進行中のゲームだけをリセットする（確認ダイアログあり。保存済みの記録は消さない） |

#### game/game_01.js

01 のルール（UI は含まない）。

| 名前 | 内容 |
| --- | --- |
| `ZERO_ONE_STARTS` / `ZERO_ONE_OUTS` / `ZERO_ONE_ROUND_LIMITS` | 選べる点数・上がり方・ラウンドの上限 |
| `readZeroOneConfig()` / `writeZeroOneConfig()` / `normalizeZeroOneConfig()` | 01 の設定（`dartsZeroOne`）の読み書き |
| `isZeroOneFinishDart()` / `isZeroOneBust()` | 上がれる 1 投か / バストか |
| `computeZeroOne(rounds, config)` | 全ラウンドを頭から計算し、ラウンドごとの点・バスト・上がり・残り、上がるまでのダーツ数などを返す |
| `syncZeroOnePosition()` | 次に入れる場所（`currentRound` / `currentDart`）を計算で決め直す（`game_core.js` の `syncPositionFromState()`）。バスト・上がりのラウンドの残りの枠と、上がったあとのラウンドは空にする |
| `getZeroOneRecord(config)` | 同じ設定で終えたゲームの上がり率・上がるまでの平均 / 最少ダーツ数 |
| `getZeroOneResult()` | 終えたゲームの結果（履歴の `zeroOne`） |
| `getRoundScoreList()` | ラウンドごとの点と終わったか（カウントアップ・01・クリケットで共通の形。クリケットはマーク数。グラフ・集計で使う） |

#### game/game_cricket.js

クリケットのルール（UI は含まない）。

| 名前 | 内容 |
| --- | --- |
| `CRICKET_TARGETS` / `CRICKET_ROUND_LIMITS` | 狙う数字（20〜15・25）/ 選べるラウンドの上限 |
| `readCricketConfig()` / `writeCricketConfig()` / `normalizeCricketConfig()` | クリケットの設定（`dartsCricket`）の読み書き |
| `getCricketMark(dart)` | 1 投が入った数字とマーク数（進行中の 1 投と履歴の 1 投のどちらでも） |
| `computeCricket(rounds)` | 全ラウンドを頭から計算し、ラウンドごとのマーク・点・全部クローズしたか、数字ごとのマーク数と点、クローズまでのダーツ数などを返す |
| `getCricketMpr(state)` | MPR（マーク ÷ 投げた本数 × 3） |
| `syncCricketPosition()` | 次に入れる場所を計算で決め直す |
| `judgeCricketRoundAward()` / `countCricketAwards()` | 1 ラウンドのアワード（`CRICKET_AWARD_KEYS`）/ その数 |
| `calculateCricketStats()` | 今のゲームの集計（MPR・マーク・点・クローズした数・ブル・トリプル・アワード） |
| `getCricketRecord(config)` | 同じ設定で終えたゲームのクローズ率・クローズまでの平均 / 最少ダーツ数・平均 / 最高 MPR |
| `getCricketResult()` / `createCricketSession()` | 終えたゲームの結果（履歴の `cricket`）/ 保存する履歴の 1 件 |
| `formatCricketDart()` | 1 投の表示（`T20` / `BULL` / `IN` / `MISS`） |

#### game/game_countup.js

カウントアップ固有のロジック。UI 生成に関わる関数は含まないものとする。

| 関数 | 内容 |
| --- | --- |
| `initGame(load)` | 設定を読み込み、ゲームを初期化する（`load` が true なら途中のゲームを復元） |
| `addDart(value, multiplier, special, boardTap)` | 1 投を記録し、3 投で次のラウンドへ進める。`boardTap` はボード形式で入力したときのタップ位置（6.3 参照） |

#### game/cu_ui.js

カウントアップの UI 生成と DOM 操作。

| 関数 | 内容 |
| --- | --- |
| `updateUI()` | 画面全体を更新し、ゲーム状態を保存する |
| `renderDart()` | 1 投分の表示を作る（ブル・ダブル・トリプル・ミスで色分け） |
| `renderRounds()` | ラウンド一覧を表示する |
| `renderGameSidePanels()` / `getGameSideLayout()` | ボードの左右のパネル（左上：Awards、左下：ヒートマップ、右上：グラフ、右下：Stats）を置く。上の 2 つは、ボードの左上の直前の 1 投の表示・右上の「全体表示」ボタンと重ならないよう 44px 下げる（`GAME_SIDE_TOP_SPACE`）。ボードの横の空き幅（最大 300px、高さの半分まで）が 120px 未満なら全部出さない。グラフは Stats の上に 90px 以上残るときだけ。`updateUI()` と `createNumberTable()`（向き・大きさが変わったとき）から呼ぶ |
| `renderGameHeatmap(size)` / `renderGameSideChart(width, height)` / `renderGameSideStats()` / `renderGameSideAwards()` | 各パネルの中身を描く（`paintRadarHeatmap()` / `paintRoundScoreChart()` / `calculateStats()`） |
| `setupGameSideCanvas()` / `getAccentRgb()` | canvas を画面の倍率に合わせる / テーマの色を canvas 用の形にする |
| `renderHeaderRound()` / `getDisplayRoundIndex()` | ヘッダーの真ん中に、今のラウンドの各ダーツの得点を表示する。数字のタップで `deleteDart()` を呼ぶ |
| `getDartClass()` | 1 投の種類（ミス・ブル・トリプル・ダブル）に合わせた色分けのクラス。Rounds とヘッダーで共通 |
| `createNumberTable()` / `createNumberRow()` | 1〜20 と D / T の入力ボタンを生成する |
| `setupTopButtons()` | Bull / In / Miss / 戻る ボタンをセットアップする |
| `updateBullModeUI()` | ブルモードの表示を更新する |
| `fitBoardColumn(useBoard)` | 横向きのボード入力で、入力エリアの列の幅をボードの高さに合わせる（`--board-col`） |
| `createNumberTable()` の切り替え | 設定が Board のときは `renderBoardInput()` でボードを表示し、`body.input-board` を付ける |
| `setupThreeFingerUndo(target)` / `showUndoToast()` | 3 本指で左にスワイプしたら戻る（`undoDart()`）。戻ったら画面中央に「戻る」を表示する |
| `toggleAreaLayout(className, onDone)` | Rounds / Stats の開閉（`body` のクラス切り替え）を、各エリアが伸び縮みするアニメーション付きで行う |

#### game/board_input.js

ボード形式の入力（SVG の生成とタップ位置の判定）。

| 名前 | 内容 |
| --- | --- |
| `BOARD_NUMBERS` / `BOARD_RADIUS` | 数字の並び（真上が 20、時計回り）と、各輪の外側の半径（ダブルの外側 = 1、本物より太い） |
| `toRealBoardPosition(x, y)` | 太く描いたボードの上の位置を、本物のボードの比率での位置に直す（履歴に保存する `pos`） |
| `getBoardHit(x, y)` | ボード上の位置から `{ value, multiplier, special, label }` を求める（DOM を使わない） |
| `createBoardSvgHtml()` | ボードの SVG を作る |
| `renderBoardInput(container)` | 入力エリアにボードを表示し、タップを受け付ける |
| `handleBoardTap(event)` | タップ位置を判定して `addDart()` に渡す |
| `renderBoardMarkers()` | 今のラウンドのタップ位置に印を付ける（`updateUI()` から呼ぶ）。拡大の倍率に合わせて印の大きさを変え、設定が Reset Each Round ならラウンドが変わったときに全体表示に戻す |
| `boardZoom` / `setupBoardZoomGestures()` | 拡大の状態（倍率・表示の中心）と、2 本指の拡大・移動の操作 |
| `toBoardPosition()` | 画面上の位置を、今表示している範囲に合わせてボード上の位置に変換する |
| `resetBoardZoom()` | 全体表示に戻す |

#### game/stats.js

スタッツ・アワードの計算。

| 関数 | 内容 |
| --- | --- |
| `judgeRoundAward(round)` | 1 ラウンドのアワードを判定する（1 ラウンド 1 つ、上位のみ） |
| `countRoundAwards(rounds)` | 全ラウンドのアワード数を数える。データ表示画面の再計算もこれを使う |
| `calculateStats()` | 現在のゲームから合計・PPD・ブル率・最高ラウンド・アワード数などを計算する |
| `updateStats()` | 計算結果を Stats エリアに表示する |
| `showAward()` | アワードの表示・非表示を切り替える |

アワードの判定条件（3 投完了したラウンドのみ）。**1 ラウンドにつき 1 つだけ**とし、複数に当てはまる場合は上の行（優先順位が高いもの）を採用する。

| 優先 | アワード | 条件 |
| --- | --- | --- |
| 1 | Ton 80 | 180 点 |
| 2 | 3 in the Black | 3 投すべてインナーブル |
| 3 | Hat Trick | 3 投すべてブル |
| 4 | 3 in the Bed | 同じ数字のトリプル（T15〜T20）に 3 本 |
| 5 | White Horse | 異なる数字のトリプル（T15〜T20）に 3 本 |
| 6 | High Ton | 151 点以上 |
| 7 | Low Ton | 100 点以上 |

例：インナーブル × 3 は 3 in the Black のみ（Hat Trick には数えない）、T20 × 3 は Ton 80 のみ、T20・T19・T18 は White Horse のみ。

#### data/data_loader.js

履歴の読み込み・加工と、History（全ゲームの一覧）の表示。

| 関数 | 内容 |
| --- | --- |
| `initDataPage()` | データ表示画面を初期化する |
| `loadSessions()` / `renderHistory()` | History の履歴カード（全ゲーム・絞り込み・10 件ずつ）を表示する / ページ送りの表示も合わせる |
| `getHistoryItems()` / `setHistoryFilter(filter)` | 絞り込んだ履歴を返す（種類とタグ） / History の種類の絞り込みを変えて描き直す |
| `renderDataTagFilterHtml()` / `dayMatchesTagFilter(dayKey)` / `setupDataTagFilter()` | タグの絞り込みのボタン（History と Stats の Tag Search で共通） / その日が選んだタグ（OR / AND）に合うか / ボタンの押下をまとめて受けて、今の画面を描き直す（`refreshDataTagFilterViews()`） |
| `createHistoryCardElement(session, type, number)` | ゲームの種類の印を付けた履歴カードを作る（トップの「その日のゲーム」でも使う） |
| `createSessionCardHtml()` | 1 ゲーム分のカードの中身を生成する（縮小表示用の要約 1 行を含む） |
| `createSessionCardElement()` | カードの外枠を作る（縮小表示・タップで開閉できる状態で作る） |
| `setupSessionCardToggle()` | 履歴カードのタップ（クリック・Enter）で、縮小表示と全項目表示を切り替える |
| `createRoundChartHtml()` | カード内のラウンドスコアのグラフを生成する |
| `getSessionAwards()` | 履歴のアワード数を返す（保存値がなければ `countRoundAwards()` で再計算） |
| `getLocalDateKey()` | 日付を "YYYY-MM-DD" にする |
| `changePage()` / `updatePaginationUI()` | History のページ送り（1 ページ 10 件） |

#### data/data.js

データ表示画面の統括。

| 関数 | 内容 |
| --- | --- |
| `changeView(mode)` | History / Stats を切り替える（古い名前の game / analysis は `normalizeViewMode()` で読み替える） |
| `renderStatsView()` | Stats：ヘッダーで選んだゲームの成績を描く（Count-Up は Stats・グラフ・ヒートマップ・散布図・期間比較、01・クリケットは `data_01.js` / `data_cricket.js`） |
| `showViewSections(mode)` | 画面に合わせて部品を出し分ける（History は `#rightPanel`、Stats は `#leftPanel`。`main` に `history-mode` / `analysis-mode`、`body` に `data-history-view` / `data-stats-view`） |
| `drawAnalysisCharts()` / `renderAnalysisScatter()` / `drawScatterChart()` | Count-Up の Stats の下のヒートマップ・タグ別散布図・期間比較グラフを描く。タグの色は使われている数の多い順に割り当てる |
| `loadStats()` / `addStat()` | 全体の Stats・Awards を表示する |
| `drawGameScoresChart()` | 直近 30 ゲームのスコア推移グラフを描く |
| `drawSelectedRangeChart()` | Period Compare（期間 A / B の数字と比較グラフ）を描く（Count-Up の Stats）。`applyRangePreset()` でボタンの期間を日付の欄に入れる |
| `renderStatsPeriod()` / `getPeriodTrend()` / `drawStatsPeriodChart()`（`data_period.js`） | Stats の Period（期間ごとの平均の推移と、今の期間・前の期間の比較）。期間の計算 `getPeriodRange()` / `formatPeriodLabel()` はトップの Practice でも使う |
| `renderTagSearch()` / `getTagSearchCompareRows()` | Count-Up の Stats の Tag Search（タグ検索用のカレンダーと、合う日・それ以外の日の成績の比較）を描く |
| `renderDayCompare()` / `drawDayCompareChart()` | Count-Up の Stats の Day Compare（2 つの日の数字と、その日のゲームのスコアの並びの比較） |
| `renderRatingReference()` | レーティング目安を表示する |
| `getScoreAxis()` | グラフの縦軸の範囲を決める。点が 1 つ・同じスコアばかりでも目盛りが重ならないよう最低 40 点の幅を取る |
| `setScoreChartTitle()` | スコアグラフのタイトルを変える |
| `redrawVisibleCharts()` | 表示中のグラフを描き直す（画面の回転・サイズ変更時） |
| `isDataPage()` | データ表示画面（`body.page-data`）かどうか。ほかの画面で読み込まれても初期化しないためのガード |
| `scheduleChartRetry()` / `resetChartRetry()` | グラフが隠れていて描けないときの再試行（最大 10 回で打ち切り）。隠れていたグラフは Stats を開いたときに描き直す |

#### data/heatmap.js

Count-Up の Stats のヒートマップ（もとの Analysis タブ）。ゲーム履歴の 1 投ごとの記録（6.2 の `darts`）を使う。図の描画（`paintHeatmap()`）はゲーム画面の「このゲームのヒートマップ」でも使うため、`countup.html` でも読み込む（`data.js` の関数には頼らない）。

| 名前 | 内容 |
| --- | --- |
| `renderAnalysisHeatmap()` | 期間で絞った記録を集計し、ヒートマップと「よく刺さった場所」・RANGE・推移を表示する（`drawAnalysisCharts()` から呼ぶ） |
| `renderHeatmapTrend(sessions)` / `getHeatmapTrendGroups(sessions)` / `drawHeatmapTrend()` | ヒートマップの期間の中の推移（ゲーム・日・週ごとの RANGE・ブル率・8 割が入る円）を折れ線で描く |
| `collectHeatmapData(sessions)` | 位置のある投の位置の一覧、刺さった場所ごとの本数、投数・ゲーム数を集める |
| `drawHeatmap(points)` / `paintHeatmap(ctx, width, height, points, highlight)` / `drawHeatmapBoard()` | ボードの図（本物の比率）を描き、その上に色を重ね、1 投ずつの位置を小さな点で描く（`highlight` の位置は白い縁取りの点） |
| `paintRadarHeatmap(ctx, width, height, points, highlight, rgb)` | ゲーム画面用のレーダー風の描画。暗い緑の円に、ボードの輪・区画の線・外周の目盛り・数字を描き、刺さった位置をぼかした光（`lighter` で重ねる）で表す。回る走査線は CSS の `.game-radar-sweep`（`conic-gradient` を回転。動きを減らす設定では止める） |
| `createSessionHeatmapHtml(session, showRange)` / `drawSessionHeatmaps(card)` | 履歴カード（カウントアップ・01）を開いたときの、そのゲームのヒートマップ。カードを作るときは位置だけを canvas の `data-points` に持たせ、開いたとき（`toggleSessionCard()`）と画面の大きさが変わったときに描く。カウントアップは 50%・80% の円も重ねる。位置の記録がないゲームは「位置の記録がありません」 |
| `getRangeStats(points)` / `getRangeFromBullRate(rate)` / `renderHeatmapRange()` / `drawRangeCircles()` / `getBoardRadiusMm()` | **RANGE の目安**：DARTSLIVE の RANGE（ブルの中心のまわりのまとまりを円の直径 mm で表したもの。算出方法は非公開）に近い値として、ブルの中心を狙ったときの縦横のばらつき σ（中心からの距離の 2 乗の平均 ÷ 2 の平方根）を求め、直径 2σ を RANGE とする（約 4 割の投が入る円。プロの RANGE 30mm 台とブル率の関係とおおむね合う）。位置の記録がないゲームでも、ブル率 = 1 − exp(−R² ÷ 2σ²)（R：アウターブルの半径）から σ を逆算して出す（ブル 0 本なら出さない）。8 割の投が入る円の直径も出す。mm はボードの大きさ（設定の Board Size：Soft 15.5 インチ = ダブルの外側の半径 197mm / Steel 13.2 インチ = 170mm）で直す。ヒートマップに RANGE の円（実線）と 8 割の円（点線）を重ね、ゲーム画面のレーダーと履歴カードのヒートマップの見出しにも RANGE を出す（01 はブルを狙う場面の投だけ。`createSessionHeatmapHtml()` の第 3 引数 `rangePoints`） |
| `getSessionRange(session)` / `getAverageRange(list)` | 1 ゲームの RANGE（位置の記録が 3 投以上のときだけ。01 はブルを狙う場面の投だけ）と、ゲームごとの RANGE の平均。ブルモードがセパレートのゲームは平均に含めない |
| `createHeatLayer()` / `getHeatmapPalette()` | 1 投ずつぼかした円を足し合わせ（`lighter`）、いちばん多い場所を最大にした相対値で 青→水色→緑→黄→赤 に色付けした画像を作る |

- 位置があるのはボード入力で入れた投だけ。「よく刺さった場所」はボタン入力の投も含めて数える
- ボードの寸法は `board_input.js` の `REAL_BOARD_RADIUS` と同じ値を持つ（データ画面ではゲーム画面の JS を読み込まないため）

#### practice/practice_stats.js・practice/practice.js・data/data_practice.js

練習モード（4.6）。記録の保存は `storage.js`（6.8）。

| 関数 | 内容 |
| --- | --- |
| `getPracticeThrows(mode)` / `summarizeBullThrows()` / `summarizeFreeThrows()` / `countPracticeDayThrows()` | `practice_stats.js`：モードごとの投げと集計（ブル率・イン率・ブル内イン率・連続ブル）。画面の操作は含まない |
| `parsePracticeHit()` / `isPracticeTargetHit()` / `summarizeTargetThrows()` / `summarizeTargetsByKey()` / `formatPracticeTarget()` | `practice_stats.js`：ターゲット練習のヒット・マークの判定と、ターゲット（数字とリングの指定）ごとの集計 |
| `advancePracticeTarget()` / `renderTargetPicker()` / `renderTargetButtons()` / `updatePracticeBoardTarget()` | `practice.js`：ターゲット練習の順送り・ランダム、選択、ボタン、ボードの明るさ |
| `getCheckoutRoutes()` / `getCheckoutDifficulty()` / `getCheckoutPool()` / `pickCheckoutQuestion()` / `computeCheckoutRun()` / `summarizeCheckoutRuns()` / `getCheckoutBest()` | `practice_checkout.js`：上がり目チャレンジの上がり方・難しさ・出題・挑戦の状態と結果。画面の操作は含まない |
| `computeShootOut()` / `computeCricketCountUp()` / `computePracticeGame()` / `summarizePracticeGames()` / `summarizePracticeGameResults()` | `practice_games.js`：シュートアウト・クリケットカウントアップの点・マークの計算とゲームごとのまとめ、合格ラインの回数（`PRACTICE_GAME_PASS_LINES`）。画面の操作は含まない |
| `startPracticeGame()` / `getPracticeGameState()` / `afterPracticeGameThrow()` / `renderPracticeGame()` | `practice.js`：シュートアウト・クリケットカウントアップのゲームの開始・状態・1 投ごとの知らせ・表示 |
| `PRO_TEST_DIVISIONS` / `getProTestScore()` / `computeProTestZeroOne()` / `computeProTestGame()` / `groupProTestGames()` / `computeProTestExam()` / `summarizeProTestEvents()` / `summarizeProTestExams()` | `practice_protest.js`：プロテストモードの区分と基準、点の付け方、01 のレグ、ゲームと Exam の合否、成績のまとめ。画面の操作は含まない |
| `getProTestState()` / `startProTestGame()` / `startProTestExam()` / `getProTestPassRates()` / `renderProTest()` / `updateProTestBoard()` / `initProTestEvents()` | `practice_protest_ui.js`：プロテストモードの画面（practice.js から呼ばれる） |
| `renderPracticeProTestSection()` | `data_practice.js`：Stats の Practice のプロテストモード |
| `renderPracticeGameSection()` | `data_practice.js`：Stats の Practice のシュートアウト・クリケットカウントアップ |
| `startCheckoutRun()` / `afterCheckoutThrow()` / `renderCheckoutPractice()` / `changeCheckoutRule()` | `practice.js`：上がり目チャレンジの挑戦の開始・1 投ごとの判定・表示・アウト方式とルール（Sudden / 3 Lives）の切り替え |
| `renderPracticeHub()` / `getPracticeHubNumbers()` / `openPracticeSettings()` / `closePracticeSettings()` | `practice.js`：Training のカード（`PRACTICE_HUB_GROUPS`・`PRACTICE_HUB_MODES`）と設定のポップアップ（`PRACTICE_SETTINGS_MODES`） |
| `addPracticeThrow()` / `undoPracticeThrow()` / `onBoardHit()` / `getBoardMarkerDarts()` / `requestPracticeWakeLock()` | `practice.js`：1 投の記録・取り消し、ボード入力の受け取りと印、Wake Lock |
| `renderPracticeData()` / `drawPracticeBullChart()` | `data_practice.js`：データ画面の Stats の Practice |

#### data/gear.js

セッティング（チップ・バレル・シャフト・フライトのパーツと、日ごとに使ったセッティング。LocalStorage `dartsGear`）の読み書きと編集画面（`#gearModal`。JS で作る）。

| 関数 | 内容 |
| --- | --- |
| `readGear()` / `writeGear()` | 読み書き（6.7 の形） |
| `addGearPart(data, type, name)` | パーツを登録（同じ種類・同じ名前〔大文字小文字は区別しない〕があればそれを返す） |
| `getDayGear(dayKey)` / `setDayGear(dayKey, ids)` | その日のセッティング（パーツの id）。全部未設定で保存すると消す |
| `getRecentGearSets()` | 前に使ったセッティング（同じ組み合わせはまとめる） |
| `getGearPartsByType(type)` / `countGearPartDays(id)` | 種類ごとのパーツ（最後に使った順）・パーツを使った日数 |
| `renameGearPart(id, name)` / `deleteGearPart(id)` | 名前の変更・削除（使った日があるパーツは消せない） |
| `openDayGearEditor(dayKey, label)` / `saveDayGearEditor()` | 編集画面を開く・保存する（新しいパーツを登録してからその日のセッティングにし、データのトップを描き直す） |

#### data/data_notes.js

日別メモ（コメント・タグ・セッティングの写真。LocalStorage `dartsDayNotesV2`）の読み書きと編集画面。2026.10.10 に Day / Week / Month / Year のビュー（もとの `data_grouped.js` / `data_detail.js`）を削除し、メモの部分だけを残した。

| 関数 | 内容 |
| --- | --- |
| `getAllDayNotes()` / `getDayNote()` / `setDayNote()` | 日別メモの読み書き（旧形式〔mode 別〕は day だけ読む） |
| `openDayNoteEditor(dayKey, label)` / `closeGroupNoteEditor()` | 編集画面（`#groupNoteModal`）を開く・閉じる。保存するとデータのトップを描き直す |
| `parseTags()` / `extractHashTags()` / `getUsedTagsForSuggestions()` / `renderGroupNoteTagSuggestions()` | タグの読み取り（カンマ・空白区切りと、コメント中の #タグ）と、使ったことのあるタグの候補 |

#### data/rating.js

| 関数 | 内容 |
| --- | --- |
| `calcDartsLiveRT(ppd)` | PPD から DARTSLIVE のレーティング目安を求める |
| `calcPhoenixRating(ppd)` | PPD から PHOENIX のレーティング目安を求める |
| `calculateRatings(sessions, window)` | 直近のゲーム（既定 20 件）からレーティング目安を求める |

PHOENIX の換算の元にした表（Rt16 / Rt30。01 の PPD とクリケットの MPR の範囲）：

<img src="images/rating_table.gif" alt="PHOENIX のレーティング表" width="360">

#### ui/chart.js

| 関数 | 内容 |
| --- | --- |
| `drawScoreChart()` | カウントアップ画面のラウンドスコアのグラフを描く。計算は行わず描画のみ。画面の倍率（devicePixelRatio）に合わせて細かく描き、ぼやけないようにする |
| `paintRoundScoreChart(ctx, width, height, rgb)` | ボードの右上の小さなラウンドスコアのグラフ（暗い画面に光る線。レーダー風のヒートマップに合わせたデザイン） |

#### ui/settings.js

| 関数 | 内容 |
| --- | --- |
| `initSettingsPage()` | 設定画面を初期化する |
| `readSettings()` / `writeSettings()` | 設定の読み書き（既定値あり） |
| `loadSettings()` / `saveSettings()` | 画面と設定を同期する |
| `applyOrientationMode()` | 画面の向きの設定を反映する |
| `updateStorageStatus()` | データ保存状況を表示する |
| `initBackupControls()` / `exportBackup()` / `importBackupFile()` | バックアップの書き出し・読み込みボタンの処理（保存は `backup_ui.js` の `saveBackupFile()`。読み込んだあとは、その時点の記録を「バックアップ済み」として数える） |
| `updateBackupInfo()` | 最後にバックアップした日時と、自動削除からの保護の状態を出す |

#### ui/backup_ui.js

バックアップの保存とお知らせ（index.html・settings.html で読み込む）。

| 関数 | 内容 |
| --- | --- |
| `saveBackupFile()` | `createBackupData()` をファイルにする。タブレット・スマホは共有シート、使えなければダウンロード。保存したら `markBackupDone()` で日時とゲーム数を記録する |
| `getBackupReminder()` | 声をかけるか決める（前回のバックアップ〔一度もなければ一番古い記録〕から日付で設定の日数以上経っていて、新しい記録がある。1 日に何ゲームしても出すのは翌日以降。「あとで」を押した日はもう出さない） |
| `renderBackupReminder()` / `initBackupReminder()` | メニュー画面のお知らせ（保存を勧める／記録が 0 件のときの読み込みの案内） |
| `showSaveFailedWarning()` | 記録を保存できなかったとき（`darts:save-failed`）に、画面の上に赤い警告と [今すぐ保存]（`saveBackupFile()`。記録は画面の中に残っているので、閉じる前に書き出せば失われない）・[閉じる] を出す。全画面の `initApp()` で受ける（countup.html でも backup.js・backup_ui.js を読み込む） |
| `requestPersistentStorage()` | `navigator.storage.persist()` で、ブラウザに自動でデータを消さないよう頼む（全画面の `initApp()` から呼ぶ） |
| `getBackupLastText()` | 「最終バックアップ：日時（ゲーム数）」の文 |

#### ui/news.js

| 関数 | 内容 |
| --- | --- |
| `initNewsPage()` / `initMainInfoSections()` | お知らせ画面・メイン画面のお知らせを表示する |
| `switchInfoTab()` | お知らせのタブを切り替える |
| `getUpdatesNewestFirst()` | 更新情報を日付の新しい順に並べる（同じ日付ならあとに書いた方が上）。`INFO_CONTENT.updates` には古い順に追記していけばよい |

## 6. データ設計

データはすべて端末のブラウザ内に保存し、外部には送信しない。

### 6.1 保存先

| キー | 保存先 | 内容 |
| --- | --- | --- |
| `dartsPracticeDB` / store `app` / key `sessions` | IndexedDB | ゲーム履歴。IndexedDB が使えない場合は LocalStorage の `dartsSessionsV2` に保存 |
| `dartsSessions` | LocalStorage | 旧形式のゲーム履歴（読み込み時に新形式へ移行） |
| `dartsPractice` | LocalStorage | 進行中のゲーム（カウントアップ） |
| `dartsPractice01` | LocalStorage | 進行中のゲーム（01） |
| `dartsZeroOne` | LocalStorage | 01 の設定（`{ start, out, rounds }`） |
| `dartsPracticeCricket` | LocalStorage | 進行中のゲーム（クリケット） |
| `dartsCricket` | LocalStorage | クリケットの設定（`{ rounds }`） |
| `dartsSettings` | LocalStorage | 設定 |
| `dartsDayNotesV2` | LocalStorage | 日別メモ |
| `dartsGear` | LocalStorage | セッティング（登録したパーツと日ごとのセッティング。6.7） |
| `dartsPracticeDB` / store `app` / key `practice:YYYY-MM-DD` | IndexedDB | 練習モードの記録（日ごとに 1 件。6.8）。使えないときは LocalStorage `dartsPracticeLocal` |
| `dartsPracticeMode` / `dartsPracticeBullInput` | LocalStorage | 練習画面で最後に選んだモード（`"free"` / `"bull"` / `"target"`）・ブル練とターゲット練習の入力（`"board"` 初期値 / `"button"`） |
| `dartsProTest` | LocalStorage | プロテストモードの区分・進め方・Drill の種目・今の Exam・今のゲーム（`{ division, style, drillEvent, exam, game: { id, ev } }`） |
| `dartsPracticeGames` | LocalStorage | シュートアウト・クリケットカウントアップの今のゲームの id（`{ shootout, crcu }`） |
| `dartsPracticeCheckout` | LocalStorage | 上がり目チャレンジのアウト方式・ヒントの ON / OFF・ルール（ライフの数 1 / 3）・今の挑戦（`{ out, hint, lives, run: { id, out, lives, questions, hints } }`） |
| `dartsPracticeTarget` | LocalStorage | ターゲット練習の設定（`{ preset: "cricket" \| "number", order: "fixed" \| "seq" \| "random", cricket, number, ring }`） |
| `dartsDataGame` | LocalStorage | データ画面の Stats で最後に見ていたゲーム |
| `dartsDataHubPeriod` | LocalStorage | データのトップの Practice で最後に選んだ期間（week / month / year） |
| `dartsStatsPeriod` | LocalStorage | Stats の Period で最後に選んだ期間（week / month / year） |
| `dartsBackupInfo` | LocalStorage | 最後にバックアップした日時とゲーム数、「あとで」を押した日時（`{ lastAt, lastCount, snoozeAt }`。バックアップの声かけに使う） |

### 6.2 ゲーム履歴（1 件）

アプリ内では以下の形で扱い、保存時は容量節約のため短縮キーに変換する。

| アプリ内 | 保存時 | 内容 |
| --- | --- | --- |
| `date` | `d` | 終了日時（ミリ秒） |
| `score` | `s` | 合計スコア（01 は減らした点。バストのラウンドは 0） |
| `ppd` | `p` | 1 投あたりの平均点 |
| `bulls` | `b` | ブル数（アウター＋インナー） |
| `innerBulls` | `i` | インナーブル数 |
| `bullRate` | `br` | ブル率（%） |
| `innerRate` | `ir` | インナーブル率（%） |
| `roundAvg` | `ra` | 平均ラウンドスコア |
| `tripleHits` | `t` | T15〜T20 の本数（保存時は配列） |
| `awards` | `a` | アワードごとの回数（保存時は配列） |
| `totalAwards` | `ta` | アワード合計数 |
| `roundScores` | `r` | 各ラウンドのスコア |
| `gameType` | `g` | ゲームの種類（`"countup"` / `"01"` / `"cricket"`） |
| `zeroOne` | `z` | 01 の結果（カウントアップは `null`。保存時は省く）。`{ start, out, rounds, finished, finishDarts, remaining }`、保存時は `[start, 上がり方（0 open / 1 double / 2 master）, rounds, 上がったか 1/0, finishDarts, remaining]` |
| `cricket` | `c` | クリケットの結果（それ以外は `null`。保存時は省く）。`{ rounds, finished, finishDarts, marks, points, mpr }`、保存時は `[rounds, 全部クローズしたか 1/0, finishDarts, marks, points, mpr]`。クリケットの履歴は `score` が点、`ppd` が 0、`roundAvg` が MPR、`roundScores` がラウンドごとのマーク数（投げたラウンドまで）、`awards` がクリケットのアワード（`marks5`〜`marks9` などを `AWARD_KEYS` の後ろに足した。それより前の記録の配列は短いので 0 になる） |
| `darts` | `dt` | 1 投ごとの記録（2026.10.7 から。下記）。それより前の記録は空の配列（保存時は `dt` 自体を省く） |
| `playerId` | `pl` | 記録の持ち主（プレイヤー ID。2026.12.31 から）。今はアカウントがないので、この端末の人を表す固定の `"local"`（`LOCAL_PLAYER_ID`）。持っていない記録も `"local"` として読む（`normalizePlayerId()`）。将来アカウントを付けたら、この ID の記録をアカウントに紐付ける（記録を書き換えずに済むよう、先に欄だけ持たせた） |
| `bullMode` | `bm` | ブルモード（2026.10.8 から）。セパレート（`"double"`）のときだけ `bm: 1` を保存する。持っていない記録は、アウターブルが 25 点の投があればセパレート、なければ FAT とみなす（`normalizeSessionBullMode()`） |

**1 投ごとの記録（`darts`）**

- 並びは 1 ラウンド目の 1 投目から順の 24 投（i 番目は i ÷ 3 の整数部分 ＋ 1 ラウンド目）。読めない 1 投は `null` にして並びを崩さない
- アプリ内：`{ hit, score, pos }`
  - `hit`：刺さった場所。`"S20"` / `"D20"` / `"T20"`（S＝シングル、D＝ダブル、T＝トリプル、1〜20）、`"OB"`（アウターブル）、`"IB"`（インブル）、`"MISS"`
  - `score`：その 1 投の得点（アウターブルはその時のブルモードで 50 か 25）
  - `pos`：ボード入力で入れたときだけ `{ x, y }`。ボタン入力は `null`
- 保存時：`[hit, score]` または `[hit, score, x, y]` の配列（未入力は `0`）
- `pos` は**本物のボードの比率での位置**（中心が原点、ダブルの外側 = 1、y は下向きが正）。ボードは押しやすいよう輪を太く描いているので、`board_input.js` の `toRealBoardPosition()` で直してから保存する。角度はそのままで、中心からの距離だけを輪ごとに比例で置き換えるので、輪の中での相対的な位置（内寄り・外寄り）は保たれる。比率はスティールボードの規格寸法（インブル 0.0374 / アウターブル 0.0935 / トリプル 0.5824〜0.6294 / ダブル 0.9529〜1）。ソフトボードの寸法で見たいときは、同じ方法で距離を置き換えればよい
- 刺さった位置のヒートマップなどの分析（11 章）に使う

項目を追加するときは、変換の 3 関数（normalize / serialize / deserialize）をそろえて変更し、欠損時の既定値を用意して既存の保存データを壊さないようにする。

### 6.3 進行中のゲーム

```js
{
  gameType: "countup",      // 01 は "01" で zeroOne: { start, out, rounds }、クリケットは "cricket" で cricket: { rounds } も持つ
  rounds: [                 // 8 ラウンド（01・クリケットは設定のラウンド数）× 3 投。未入力は null
    [{ value, multiplier, score, special, boardTap?, pos? }, …],
    …
  ],
  currentRound, currentDart, lockedRound
}
```

`special` はブルの場合に `"outerBull"` / `"innerBull"` が入る。

`pos` はボード形式で入力したときだけ付く、本物のボードの比率に直した位置で、ゲーム終了時に履歴の `darts`（6.2）に保存する。

`boardTap` はボード形式で入力したときだけ付くタップ位置 `{ x, y }`（ボードの中心が原点、ダブルの外側 = 1、y は下向きが正）。本物より太く描いた輪の上での位置なので、そのままでは本物のボードの座標ではない。進行中のゲームの印の表示にだけ使い、ゲーム履歴には保存しない（履歴には `pos` を保存する）。

### 6.4 設定

```js
{
  bullMode: "fat" | "double",
  inputMode: "board" | "buttons",                                     // 保存されていなければ "board"
  boardZoomReset: "manual" | "round",                                 // ボードの拡大を戻すタイミング
  boardSize: "soft" | "steel",                                        // ボードの大きさ（RANGE の mm に使う）
  boardColor: "live" | "phoenix",                                     // ボード入力のボードの色
  boardUndoButton: boolean,                                           // ボード入力で戻るボタンを出すか（ないときは出さない）
  undoSwipeDirection: "left" | "right",                               // 3 本指スワイプで戻る向き
  orientationMode: "auto" | "portrait" | "landscape",
  gamePanels: { round: boolean, stats: boolean },                     // false で隠す。ない項目は表示
  backupReminder: "daily" | "weekly" | "off"                          // バックアップを勧める頻度（ないときは daily）
}
```

### 6.5 日別メモ

```js
{
  "2026-09-29": { comment, tags: [ … ], imageData /* 画像の Data URL */, updatedAt }
}
```

- **写真は縮めて保存する**（`data_notes.js` の `shrinkImageToDataUrl()`）：LocalStorage は全部で 5MB 前後しか入らないため、選んだ写真を長い辺 1280px 以下の JPEG（画質 0.8。350KB を超えたら 0.65 → 0.5）にしてから保存する。縮めても小さくならない・読めない画像は元のまま。前の版で撮ったままの大きさで保存した写真（400KB 超）は、データ画面を開いたときに縮め直す（`shrinkStoredNoteImages()`）
- **保存できなかったとき**：容量がいっぱいなどで保存できなければ、メモの編集画面を閉じずに「容量がいっぱいでメモを保存できませんでした」と出す（`setDayNote()` / `saveAllDayNotes()` が false を返す）

### 6.6 バックアップ（書き出し・読み込み）

設定画面の「データのバックアップ」から、ゲームの記録と日別メモとセッティングを 1 つの JSON ファイルに書き出し、別の端末で読み込める。進行中のゲームと設定は含めない。

```js
{
  app: "darts-practice",       // このアプリのファイルかの確認用
  version: 5,                  // ファイル形式のバージョン（1：最初の形式、2：ゲーム履歴に darts が加わった、3：gear、4：practice、5：playerId が加わった）
  exportedAt: "2026-09-30T…",  // 書き出した日時
  playerId: "local",           // この端末の記録の持ち主（6.2 の playerId。練習モードの記録もこの人のもの）
  sessions: [ … ],             // ゲーム履歴（アプリ内の形式。6.2 の左列）
  dayNotes: { "2026-09-29": { … } },  // 日別メモ（6.5 と同じ形）
  gear: { parts: [ … ], days: { … } },  // セッティング（6.7 と同じ形）
  practice: { "2026-12-29": [ … ] }    // 練習モードの記録（6.8 の 1 投の配列を日ごとに）
}
```

- **書き出し**：タブレット・スマホでは共有シート（「ファイルに保存」や AirDrop）を開き、PC ではダウンロードする
- **読み込み**：今の記録は消さずに、まだない記録だけを追加する。同じゲームかどうかは「種類・終了日時・スコア」で判定する。日別メモは、その日のメモがないか、読み込む方が新しい（`updatedAt` が大きい）場合だけ入れ替える。セッティングのパーツは id でまとめてない id だけ足し、日ごとのセッティングはメモと同じく、ない日か新しい方を使う
- 読み込む前に、追加する件数を確認ダイアログで表示する
- **バックアップの声かけ**（`backup_ui.js`）：ブラウザのアプリは操作なしに端末のファイルへ保存できないため、メニュー画面で保存を勧め、ワンタップで保存する。最後にバックアップした日時とゲーム数は `dartsBackupInfo` に残し、設定画面に出す。ブラウザのデータを消すとこの記録も消えるので、消したあとは「まだ一度もバックアップしていません」から数え直す。記録が 0 件のときはメニュー画面に読み込みへの案内を出す
- **自動削除からの保護**：起動のたびに `navigator.storage.persist()` を呼び、容量が足りないときなどにブラウザが自動でデータを消さないよう頼む（認められるかはブラウザが決める。自分でブラウザのデータを消すと消える）
- 形式を変えるときは `BACKUP_VERSION` を上げる。アプリより新しいバージョンのファイルは読み込まない。古いバージョンのファイルはそのまま読める（バージョン 1 のファイルのゲーム履歴は darts なしとして読む。バージョン 2 以前のファイルはセッティングなし、3 以前は練習モードの記録なし、4 以前は持ち主を `"local"` として読む）。練習モードの記録は、日ごとにまだない投げ（時刻 `t` で見分ける）だけを足す

### 6.7 セッティング

```js
{
  parts: [ { id: "g…", type: "tip" | "barrel" | "shaft" | "flight", name: "TIGA SONIC 18g", createdAt } ],
  days: { "2026-11-05": { tip: "g…", barrel: "g…", shaft: "g…", flight: "g…", updatedAt } }  // 未設定のパーツは ""
}
```

- パーツは種類ごとに名前で登録する。日ごとの記録はパーツの id で持つので、名前を直すと前の日の表示も変わる。使った日があるパーツは消せない
- 今後、パーツごとに成績を絞り込む（そのパーツを使った日のゲームだけを見る）ための記録

### 6.8 練習モードの記録

ゲームの記録とは別に、日ごとに 1 件で持つ（1 投ごとに保存するので、その日の分だけを書き直す。全部をまとめて書き直すと投数が増えたときに重くなる）。`storage.js` の `initPracticeStorage()` / `readPracticeDays()` / `writePracticeDay(day, throws)`。

```js
// IndexedDB（ゲームの記録と同じ dartsPracticeDB の app ストア）
{ id: "practice:2026-12-29", day: "2026-12-29", throws: [ 1 投, … ], pl: "local", updatedAt }  // pl：持ち主（6.2 の playerId。2026.12.31 から）

// 1 投
{
  t: 1798540000000,   // 時刻（ms。同じ日の中で重ならない。バックアップの重複判定にも使う）
  m: "bull",          // モード（"free" フリースロー / "bull" ブル練 / "target" ターゲット練習 / "checkout" 上がり目チャレンジ / "shootout" シュートアウト / "crcu" クリケットカウントアップ / "protest" プロテストモード）
  h: "OB",            // 刺さった場所（"S20"・"T19"・"D16"・"OB"・"IB"・"MISS"）
  s: 50,              // 点（ブルは設定の Bull Mode で 50 / 25）
  i: "button",        // 入力（"board" / "button"）
  x: 0.012, y: -0.03, // 位置（ボード入力だけ。6.2 の darts の pos と同じ本物のボードの比率）
  tg: 20, rg: "any",  // ターゲット練習だけ：狙った数字（25 はブル）とリングの指定（"any" / "S" / "D" / "T"）
  ru: 1798540000000, qi: 3, q: 81, r: 81, o: "master", hn: 0, lv: 3
                      // 上がり目チャレンジだけ：挑戦の id・何問目・出題・その投げの前の残り・アウト方式・ヒントを出していたか・ライフの数（Sudden は 1。無い古い記録も 1）。
                      // 成功・失敗・上がった数は記録から計算する（computeCheckoutRun()）
  // シュートアウト・クリケットカウントアップは ru（ゲームの id）と rd（何ラウンド目。0 から）。点・マークは記録から計算する（computePracticeGame()）
  // プロテストモードは dv（区分）・ev（種目 "shootout" / "01" / "crcu" / "perfect"）・ru・rd・ex（Exam の id。Drill は無し）。s は区分のブルの決まりの点
}
```

- IndexedDB が使えない・書けないときは LocalStorage `dartsPracticeLocal`（`{ "YYYY-MM-DD": [ … ] }`）に書き、次に開いたときに IndexedDB に移す。どちらにも書けなければ保存できなかった警告を出す（`darts:save-failed`）
- 集計はモードごと。ヒートマップは位置のある投げ（ボード入力）だけ

## 7. データフロー

### 7.1 ゲーム画面の処理フロー

1. `main.js` の `initApp()` が実行され、保存領域を準備し、端末を判定する
2. `cu_ui.js` の `setupTopButtons()` と、`game_countup.js` の `initGame()` から呼ばれる `createNumberTable()` で入力ボタン（設定が Board なら `board_input.js` のボード）を生成する
3. `main.js` の `registerEvents()` でイベントを登録する
4. ユーザーが入力ボタンを押す（ボード形式ならボードをタップし、`handleBoardTap()` が位置を判定する）
5. `game_countup.js` の `addDart()` で 1 投を記録する
6. `cu_ui.js` の `updateUI()` が画面を更新する（`stats.js` で計算 → 表示、`chart.js` でグラフ描画）
7. `storage.js` の `saveGame()` で進行中のゲームを保存する
8. 8 ラウンド終了後に NEXT GAME を押すと、`game_core.js` の `nextGame()` → `storage.js` の `saveSession()` で履歴に追加し、次のゲームを始める

### 7.2 データ表示画面の処理フロー

1. `data_loader.js` の `initDataPage()` が実行される
2. `storage.js` の `initSessionsStorage()` → `readSessions()` で履歴を取得する
3. トップ（`data_hub.js` の `renderDataHub()`）を出す。History：`loadSessions()` で全ゲームのカード表示。Stats：`data.js` の `renderStatsView()` でヘッダーで選んだゲームの成績・グラフを描画する

## 8. モジュール責務定義

### 8.1 責務分離の原則

- ビジネスロジック（ゲーム処理）と UI 操作を分離する
- データの永続化（`storage.js`）は他のロジックに依存しない
- 統計計算（`stats.js`）は再利用可能にする
- 各モジュールは単一の責務を持つ

### 8.2 モジュール依存関係

```mermaid
graph LR
  main[init/main.js] --> gc[game/game_countup.js]
  main --> cui[game/cu_ui.js]
  cui --> board[game/board_input.js]
  board --> gc
  cui --> gc
  gc --> cui
  gcore[game/game_core.js] --> gc
  cui --> stats[game/stats.js]
  cui --> chart[ui/chart.js]
  cui --> storage[core/storage.js]
  gcore --> storage
  storage -. 計算を借りている .-> stats
  dl[data/data_loader.js] --> storage
  dl --> stats
  data[data/data.js] --> dl
  data --> rating[data/rating.js]
  notes[data/data_notes.js] --> dl
  hub[data/data_hub.js] --> gear[data/gear.js]
  practice[practice/practice.js] --> pstats[practice/practice_stats.js]
  practice --> storage
  practice --> board
  dpractice[data/data_practice.js] --> pstats
  hub[data/data_hub.js] --> dl
  settings[ui/settings.js] --> storage
  main --> state[core/state.js]
  main --> core[core/core.js]
```

## 9. PWA（オフライン対応）

- `manifest.json` によりホーム画面に追加でき、全画面（standalone）で起動する
- `sw.js` は、HTML はネットワーク優先、それ以外（JS・CSS・画像）はキャッシュ優先で配信する
- HTML は `cache: "no-cache"` で取りに行き、ブラウザが手元に残している HTML（GitHub Pages は 10 分ほど残る）をそのまま使わない。インストール時の先読み（`PRECACHE_URLS`）も `cache: "reload"` でサーバーから取り直す。これがないと、更新直後に画面ごとに新旧のファイルが混ざったり、新しい版のキャッシュに古いファイルが入ったりする
- **JS / CSS を変更したら `sw.js` のキャッシュ名（`darts-app-vN` / `darts-runtime-vN`）の番号を上げる。** 上げないと、利用者の端末に古いファイルが残り続ける
- 新しいファイルを追加したら `PRECACHE_URLS` にも追加する
- **上の安全領域（`--safe-top`）**：各画面のヘッダー・サイドメニューなどは、`env(safe-area-inset-top)` を直接使わず、`base.css` の CSS 変数 `--safe-top` の分だけ下げる。iOS 26 以降（2026.10 に iOS 27 で確認）のホーム画面アプリでは、ステータスバーの下まで画面の上端がぼかされてヘッダーが見にくくなるため、iOS のホーム画面アプリ（`display-mode: standalone` かつ `-webkit-touch-callout` に対応）のときだけ 16px 余分に下げている。新しく画面の上に部品を置くときも `--safe-top` を使う
- 公開：GitHub Pages（main ブランチの / root）で `https://izayoisinya.github.io/darts-practice/` に公開している。main が更新されるたびに GitHub Actions の「pages build and deployment」が走って反映される（通常 1〜2 分）。GitHub Actions の障害で公開処理が順番待ちのまま止まり、取り消しもできなくなることがある。また、こちらの変更と関係なく deploy のステップが「GITHUB_TOKEN に id-token: write の権限がない」というエラーで失敗し、やり直しも順番待ちのまま止まることがある（2026.10.7）。どちらも main に新しいコミットを入れると、公開処理が新しく走り直す
- **利用状況の計測（GoatCounter）**：自分以外に使っている人がいるか・どこから来たかを知るためだけに、トップページ（`index.html`）の閲覧数を匿名で数える
  - 計測のタグは `index.html` の `<head>` の 1 か所だけ（ほかの画面には入れない。画面の行き来で数が増えたり、どの機能を使ったかまで追ったりしないため）。PWA の `start_url` は `./` なので、ホーム画面のアイコンから開いてもトップを通る
  - 送らないもの：練習記録・スコア・投げた位置・メモ・セッティング・プレイヤー ID・端末の識別子などアプリのデータ。カスタムイベントもない。送るのは GoatCounter の `count.js` が標準で送るもの（ページのパス・参照元・画面の大きさなど）だけ
  - 公開先のホスト（`COUNT_HOST` = `izayoisinya.github.io`）で開いたときだけ `https://gc.zgo.at/count.js` を読み込む。localhost などでは読み込まない
  - 同じタブ（ホーム画面のアプリなら 1 回の起動）の中では 1 回だけ（sessionStorage `dartsGoatCounted`）。ほかの画面からトップに戻ったり、再読み込みしたりしても数え直さない
  - サイトコードは `GOATCOUNTER_CODE` の 1 か所だけ（`dartspractice`。管理画面は https://dartspractice.goatcounter.com 。素数アレンジ 163 のサイトとは分けている）。空にすると何も読み込まない
  - 自分のアクセスを数えないとき：公開先で `index.html#toggle-goatcounter` を開くと、その端末・ブラウザの LocalStorage `skipgc` を切り替える（GoatCounter と同じ決まり）。GoatCounter の管理画面で自分の IP を除外してもよい
  - 計測をやめるときは、`index.html` の計測のブロック（コメントと `<script>`）を消すだけでよい
  - `sw.js` はほかのドメインへの通信には手を出さない（`fetch` で自分のドメイン以外は素通し）ので、計測のスクリプトはキャッシュされない。オフラインのときや読み込みに失敗したときは数えられないだけで、アプリはふつうに使える
  - トップを通らない入口：Android のホーム画面のアイコンの長押し（`manifest.json` の `shortcuts`。練習画面に直接入る）とブックマークは数えない。漏れが大きいと分かったら入口を見直す
  - 説明：お知らせ（Info とメイン画面のお知らせ）の「計測」。README にも同じ扱いを書く
- アイコン：Android などは `manifest.json` の `icon-192.png`（192px）/ `icon-512.png`（512px）、iPad・iPhone は各 HTML の `apple-touch-icon.png`（180px）を使う。iOS は画像をそのまま角丸で切り抜くため、Android 用より D を小さく（高さ約 50%）している
- **iOS 26 のホーム画面アプリの高さの不具合（WebKit Bug 301108）**：`viewport-fit=cover` ＋ `black-translucent` で起動すると、`height: 100%` / `100dvh` / `100svh` / `innerHeight` が上の安全領域の分（iPad で約 32px）だけ短くなり、画面の下に隙間ができる。画面に固定（`position: fixed`）した要素の下端もその分上にずれる。対策として、`@media (display-mode: standalone)` かつ iOS（`@supports (-webkit-touch-callout: none)`。iOS の Safari だけが対応）のときだけ以下を指定している。Android のホーム画面アプリでは起動直後の `100lvh` が実際の画面より高くなり、画面を回転するまで下が見切れるため、Android には適用しない
  - `html { height: 100lvh }`（`base.css`。`100lvh` だけが正しい高さを返す）
  - サイドメニュー・右端の帯・オーバーレイも `height: 100lvh`（`lay_menu.css`）
  - データ表示画面のフッターは `position: absolute` にして `body` の下端に置く（`lay_data.css`）
  - 新しく画面下に固定する部品を作るときも、この点に注意する

## 10. 現状の課題

設計原則と実装が食い違っている箇所や、気になる点をまとめる。直したら本節から消す。

| 箇所 | 内容 |
| --- | --- |
| `storage.js` の `saveSession()` | 履歴の値を `stats.js` の `calculateStats()` で計算しており、「永続化は他に依存しない」原則から外れている |
| `stats.js` の `updateStats()` / `showAward()` | 画面への表示（DOM 操作）を行っており、「stats は計算のみ」の原則から外れている |
| `data.html` | `initDataPage()` が `<body onload>` と `DOMContentLoaded` の両方から呼ばれ、2 回実行されている |
| 設定画面の Rounds | 8 / 10 / 15 の選択肢はあるが保存されず、ゲームにも反映されない（8 固定） |
| スマホ横向きのカウントアップ画面 | ラウンド合計の数字が右端で切れて見える場合がある（iPhone 13 相当の画面で確認） |
| スマホ横向きのカウントアップ画面の Score Graph | Stats を開いたとき、画面の高さが足りないと横軸ラベル（R1〜R8）が下端で切れる（750×342px の画面で確認。実機では未確認） |
| develop ブランチの未移植分 | 2026.4.11〜4.29 に develop ブランチで作り、main に入っていない機能のうち、次は未移植（タグの絞り込みと複数タグの AND / OR は 2026.10.10 に History と Stats の Tag Search で作り直した）：Input エリアの拡張、タブレット縦・横 2 カラムのレイアウト調整（ボード入力で変わる見込みのため保留）。バックアップとカウントアップのグラフ修正は main で別に作り直し済み |
| `core.js` の `detectDevice()`（端末判定） | Android は幅 1500px 未満だとスマホ判定になり、iPad と同じ大きさの 10〜11 インチ Android タブレット（例：Galaxy Tab S4 横 1138px）もスマホ用レイアウトになる。iPad は幅に関係なくタブレット判定で、基準がそろっていない。RedMagic Astra（約 9 インチ）は現状のスマホ用レイアウトで不自由なし。**一般公開前に**「画面の短い辺が一定以上ならタブレット」など iPad / Android 共通の基準に見直し、Astra をどちらに寄せるかは実機で見比べて決める |

## 11. 今後の拡張予定

**練習モード**（4.6。2026.12.29 にフリースロー・ブル練・ターゲット練習・上がり目チャレンジ、2026.12.31 にシュートアウト・クリケットカウントアップを実装）


**ゲーム追加**

- ハーフイット
- シュートアウト（2026.12.31 に練習モードとして実装。ゲーム画面のゲームにするかは未定）
- プロテストモード：2026.12.31 に練習モードとして実装（4.6）。今後は本番の 1 日の流れ（受けられる回数の制限など）を公式の要項で確かめて合わせる、ゲーム画面の 01 との記録の共有を検討

**機能追加**

- 高度な分析機能（ブル練習分析・スタッツ分析など）
- **ダーツボード形式の入力**（最終目標は刺さった位置の分析）
  - 1〜3 は 2026.10.5 に実装済み（`board_input.js`）。4 も 2026.10.7 に実装済み（6.2 の `darts` に位置を保存し、データ画面の Analysis タブにヒートマップを表示。`heatmap.js`）。グルーピングの広がりなどの分析は今後
  1. 入力パネルをダーツボード（SVG）で表示し、タップした場所から点数・S/D/T・ブルを求めて `addDart()` に渡す。点数計算・アワード判定・保存の処理は変えない。ボードの外は Miss
  2. 指で押せるよう、トリプル・ダブルの輪は本物の比率より太く描く（iPad の入力エリアに本物の比率で描くと輪の幅が 7px 前後になり押せない）
  3. 設定画面で「ボタン形式 / ボード形式」を切り替えられるようにする（今のボタン形式も残す）
  4. 最終目標：刺さった位置（ボード上の座標）を 1 投ごとに保存し、データ画面でヒートマップやグルーピングの広がりなどを表示する。保存形式が増えるため、serialize / deserialize / normalize とバックアップの対応が必要（`CLAUDE.md` のデータ保存のルール参照）
- **カメラからの自動入力**（入力の最終形。使っているボードは非電子の ZERO ボードのため、自動入力はカメラ以外に手段がない）
  - カメラ入力を主にし、手入力は判定が外れたときの修正用にする。流れは「3 投ごとに撮影 → 3 本の位置を推定してボード上に印を表示 → 合っていれば確定、ずれた矢だけボード形式の入力で正しい位置をタップして直す」。ボード形式の入力はそのまま修正画面として使う
  - できれば 1 カメラ。難しければ左右 2 カメラ（2 台以上は PC やラズパイなど別の機器が必要になる見込み）
  - 位置の細かさは「セグメントの中を 6 分割くらい」で十分とする。考え方は距離方向に 3 分割、角度方向に半分
    - ブル寄りの内側シングルはセグメントの幅が狭く（ブルのすぐ外で 5mm 前後）、角度で分けても判定誤差に埋もれるため、分割数を減らす（角度は分けない）
    - トリプル・ダブルの帯は幅が 1cm 前後しかないため、距離方向に分けるとしても内寄り／外寄りの 2 分割が限界
  - 保存は区画ではなく**座標**で行い、区画への分け方は分析時に決める（後から分割数を変えても過去の記録を分け直せる）。1 投ごとに「カメラ判定のまま／手で修正」の区別も残し、カメラの判定精度の確認に使う
  - **キャリブレーション**：アプリにカメラ映像を表示し、20・6・3・11 のダブルの外側の角を順にタップする。この 4 点から斜めの映像を正面から見たボードに直す変換を求め、映像上の位置をボード上の座標に変換する。カメラを動かさない限り 1 回でよい（動いたらやり直し）
  - **撮影ボタンなしの自動判定**：映像を常に見張り、変化を検出する
    1. 矢が刺さる：変化を検出 → 揺れが止まるまで待つ → 直前の静止画との差から新しく刺さった矢を見つけ、矢の軸の向きから先端の位置を推定する（1 カメラだと先端は矢の陰になるため）
    2. 3 本たまったら、3 本の位置を自動入力する
    3. 矢を抜く：大きな変化のあと、何も刺さっていないボードに戻ったら次のラウンドへ
  - **自動でいかないとき**は撮影ボタンを押して判定し直すか、ボード形式の入力で手で直す。想定される場面：
    - ボードの外に外れた矢（Miss）は変化として出ないため、Miss は手で押す運用
    - 矢同士が重なって 3 本見つからない
    - 投げる人の影・照明の変化による誤検出（ボード照明があると安定する）
  - **置き方**：カメラはボードの近く（斜め横）に置く必要がある。iPad 1 台だと iPad をボード横に固定することになり、投げる位置から画面が見えにくい。スマホをカメラにして iPad で表示する形は使いやすいが、2 台の間でデータをやり取りする仕組みが必要。作り始める前にどちらにするか決める
  - 技術的にはブラウザだけで実現できる（カメラ映像の取得と画像処理。OpenCV.js などのライブラリ、または自前の処理）。判定は数フレーム/秒で十分。オフラインで使えるよう、ライブラリを使う場合は Service Worker のキャッシュに入れる
  - 進め方：① カメラ映像の表示と 4 点キャリブレーション → ② 撮影ボタンで 1 枚撮って判定（半自動）で精度を固める → ③ 映像を見張って自動判定（だめなときは ② に戻る）
  - **スマホ 2 台をカメラにする案**（2026.11.28 の候補）：2 台で左右から撮って刺さった位置を読み取る
  - **競合**：そらさんの「オートスコア for ソフトダーツ」がベータまで進んでいて、カメラ入力で勝負するのは厳しくなった。作り込むより、記録の分析側（下記）に力を入れる方向で考える
- **刺さった位置の可視化の活用**：1 投ごとの位置をボード図に落として、グルーピング（まとまり）の広がりを見せる。振り返り動画の素材にも使う
- **記録の分析側を強みにする**：実ブラウザのレビュー（2026.12.4）で、ヒートマップやレーティング換算などの分析側に価値がありそうという話が出た。入力の自動化（カメラ・電子ボード）より、分析を充実させる方向
- 電子ボード（Granboard / DARTSLIVE HOME など）の Bluetooth 接続：**DARTSLIVE HOME とペアリングして自動入力する案は却下済み**（本体を持っていない・実現できるか分からないため）。公式アプリを使わずに受け取れる可能性はある（Granboard は有志の解析例あり。DARTSLIVE HOME は情報なし）。ただし非公式でファームウェア更新で動かなくなるおそれがあり、iPad / iPhone の Safari は Web Bluetooth 非対応で、取れるのはセグメントだけ（座標は取れない）。一般公開時に電子ボード利用者向けのおまけとして検討する程度
- ユーザーアカウント機能
- オンライン対戦
- AI との対戦

**一般公開・料金（未決定）**

- 公開の形の 3 案：① 無料公開を先に出す ② 買い切りで全機能を解放する ③ 無料＋投げ銭
- 有償にする中身の方針：新しく有償の機能を作るのではなく、**今ある機能の中から無料で使える範囲を選ぶ**。案として出た「登録件数の上限解除」は、上限があると使われなくなる心配があるため見送り。「詳細分析の有償化」は候補
- **利用状況の計測**：PWA で公開すると、どれくらい使われているか分からない。GoatCounter か Cloudflare Web Analytics を入れる案（未決定）。入れると閲覧数を数えるために外部と通信する（記録は送らない。オフラインのときは数えないだけで、アプリの動きには影響しない）

## 12. 更新履歴

| 日付 | 内容 |
| --- | --- |
| 2026.3.23 | 初版（LaTeX） |
| 2026.9.30 | 現行コードに合わせて全面改訂し、Markdown 化。画面画像を撮り直し、データ設計・PWA・現状の課題の章を追加 |
| 2026.9.30 | アワード判定を `stats.js` に一本化。1 ラウンド 1 アワード（優先順位あり）に変更し、3 in the Bed / White Horse で T15 が判定されない不具合を修正 |
| 2026.9.30 | 日別詳細画面のゲーム番号のずれを修正し、新しいゲームから表示するよう変更 |
| 2026.9.30 | カウントアップ画面の Rounds / Stats の開閉モーションを、端末・向きに関係なく同じ伸び縮みの動きにそろえた |
| 2026.9.30 | カウントアップ画面で安全領域の余白が重複し、ヘッダーとカラムの間が空く・下端が切れる不具合を修正 |
| 2026.9.30 | データ表示画面で安全領域の余白が重複し、画面下端がはみ出す・フッターのボタンがホームバーに重なる不具合を修正 |
| 2026.9.30 | 設定画面にデータの書き出し・読み込み（バックアップ）を追加 |
| 2026.9.30 | カウントアップ画面のスコアグラフがデータ画面のスコア推移で上書きされる不具合を修正（カウントアップ画面からデータ画面用 JS の読み込みを削除）。データ画面のグラフ描画の再試行が止まらない不具合を修正 |
| 2026.9.30 | グラフ描画を修正：データ 1 件・同じスコアのときの縦軸、詳細ビューのグラフタイトル、カウントアップのグラフのぼやけ、回転時にデータ画面のグラフが描き直されない不具合 |
| 2026.10.1 | iOS 26 のホーム画面アプリで画面の下に隙間ができる不具合に対応。カウントアップ画面のカラムとデータ画面のフッターの下の余白を、ホームバーの分と通常の余白の大きい方だけにした |
| 2026.10.1 | データ表示画面：iPad でスクロールできない不具合を修正（メイン部分を位置で決める形に変更）。タブレット縦向きを 1 パネル表示に。フッターの背景を不透明に |
| 2026.10.1 | 設定画面がスクロールできない不具合を修正し、横向きは 2 列・縦向きは 1 列のレイアウトに。ヘッダーをほかの画面とそろえた |
| 2026.10.2 | データ表示画面の履歴カードを、普段は縮小表示・タップで全項目表示に |
| 2026.10.2 | お知らせ画面の背景が中身の長さで変わる不具合を修正し、ヘッダーをほかの画面とそろえた |
| 2026.10.2 | お知らせ：更新情報を新しい順に表示（お知らせ画面・メイン画面）、箇条書きの「•」を削除 |
| 2026.10.3 | メイン画面のレイアウトを組み直した（左右 2 列を画面の高さに合わせて伸ばし、空白をなくした。ヘッダーをステータスバーと重ならないようにした）。設計書の画面画像を撮り直した |
| 2026.10.3 | サイドメニューの「Reset Game」をカウントアップ画面以外から外した |
| 2026.10.3 | 「Reset Game」を進行中のゲームだけのリセットに変更（これまでは全ゲーム履歴も削除していた） |
| 2026.10.3 | iPad・iPhone 用のアイコン（apple-touch-icon.png）を追加し D を小さく。Android 用アイコンをファイル名どおりのサイズに |
| 2026.10.3 | 今後の拡張予定に「ダーツボード形式の入力」と、最終目標（刺さった位置の分析）を追記 |
| 2026.10.3 | 今後の拡張予定に「カメラからの自動入力」（カメラ主体＋手修正、位置の分割の考え方、座標での保存）と電子ボード接続の検討メモを追記 |
| 2026.10.3 | カメラ自動入力に、4 点（20・6・3・11）のキャリブレーション、撮影ボタンなしの自動判定と、だめなときの撮影ボタン・手修正、カメラの置き方、進め方を追記 |
| 2026.10.3 | Android のホーム画面アプリで、起動直後に全画面の下が見切れる（回転すると直る）不具合を修正。iOS 26 向けの高さ対策（`100lvh` など）を iOS だけに適用するようにした |
| 2026.10.5 | 今後の拡張予定（ゲーム追加）に「プロテストモード」を追記 |
| 2026.10.5 | カウントアップにボード形式の入力を追加（`board_input.js`）。設定画面の Input Style で Buttons / Board を切り替え。スマホ縦はボードを横幅いっぱいに表示 |
| 2026.10.6 | PWA の章に GitHub Pages での公開の流れと、公開処理が止まったときの対処を追記 |
| 2026.10.6 | develop ブランチから移植：カウントアップ画面の Rounds / Stats の表示・非表示（Game Panels）、データ画面のタブの表示・非表示（Data Tabs）、Analysis タブ（タグ別散布図・期間比較グラフ） |
| 2026.10.7 | ボード入力：横向きで Input だけを表示するときのレイアウトを整え（ボードを大きく、ボタンを右の列に）、トリプルの輪を少し細くした |
| 2026.10.7 | ボード入力を 2 本指で拡大（最大 4 倍）・移動できるようにした。拡大を戻すタイミングを設定画面の Board Zoom で選べる |
| 2026.10.7 | ボード入力：ダブルの輪をトリプルと同じ太さに細くし、Bull / Miss ボタンを隠した |
| 2026.10.7 | カウントアップ画面で 3 本指を左にスワイプすると戻る（最後の 1 投を取り消す）ようにした。ボード入力では In ボタンも隠し、戻るだけにした |
| 2026.10.7 | 3 本指スワイプで戻る向きを設定（Undo Swipe）で選べるようにした。ボード入力では Bull Mode と戻るボタンを隠し、戻るボタンは設定（Board Undo Button）で出せるようにした。設定画面の Game Panels を Display 欄へ移した |
| 2026.10.7 | カウントアップ画面のヘッダーで、合計スコアの右に今のラウンドの各ダーツの得点を表示するようにした |
| 2026.10.7 | ヘッダーのラウンドの得点をヘッダーの真ん中に固定し、合計スコアと同じ光る数字のデザインにした |
| 2026.10.7 | ゲーム履歴に 1 投ごとの記録（刺さった場所と、ボード入力なら本物のボードの比率での位置）を保存するようにした。バックアップのファイル形式を 2 に上げた |
| 2026.10.7 | データ画面の Analysis タブにヒートマップ（刺さった位置の分布と、よく刺さった場所の割合）を追加（`heatmap.js`） |
| 2026.10.7 | 入力形式の初期値をボードに変更（設定画面で Buttons を選んで保存していれば今までどおり） |
| 2026.10.7 | PWA の章の公開処理のメモに、deploy が権限エラーで失敗した場合を追記 |
| 2026.10.7 | サイドメニューを右から横にすべって出るようにし、右端からのスワイプで開く・右へのスワイプで閉じるようにした。メニューの中身が安全領域（ステータスバーなど）に重ならないようにした |
| 2026.10.7 | 横向きのボード入力で、ボードが入力エリアの高さいっぱいになるよう入力エリアの幅を決めるようにした |
| 2026.10.7 | 設定画面：画面の向きと関係ない項目を変えたときに、回転ロックの結果の文が出ないようにした。Free は解除の命令が使えない端末でも「回転モード: Free」と表示し、開いたときの「この端末では回転設定を制御できません」の誤表示も直した |
| 2026.10.7 | サイドメニューを開くスワイプを、画面の右端から 48px 以内のどこから始めても効くようにした。画面の端からのスワイプでブラウザが戻る・進むのを止めた |
| 2026.10.7 | iOS のホーム画面アプリで、画面の上端のぼかし（iOS 26 以降）にヘッダーが重ならないよう、全画面の上の余白を 16px 広げた（`--safe-top`） |
| 2026.10.7 | メイン画面の更新情報を新しい 4 件だけにし、「すべての更新情報」ボタンを追加。高さに余裕のあるスマホ横（Android タブレット）では、タブレット横と同じく画面の高さに収める。3 本指スワイプで戻るを画面全体で受け、Android で途中で打ち切られても判定するようにした |
| 2026.10.7 | ヘッダーの今のラウンドの数字をタップすると、その 1 投を消せるようにした（`deleteDart()`）。Android で 3 本指のジェスチャーを OS 側で使いたい場合の代わり |
| 2026.10.7 | 各画面の左右の余白を `--gutter-left` / `--gutter-right` にそろえた（右だけ広かったのをやめ、横向きの iPhone では左右の安全領域も空ける）。iPhone 横の Rounds で 3 投目のマスと合計が切れていたのを直した。Android ではサイドメニューを開くスワイプを右端 96px 以内から始められるようにした |
| 2026.10.7 | ゲーム画面で、ボードの左に空きがあるとき（横向きで Input だけのときなど）左下にこのゲームのヒートマップを出すようにした（`renderGameHeatmap()`。`heatmap.js` の描画を `paintHeatmap()` に分けて共用） |
| 2026.10.7 | ゲーム画面のこのゲームのヒートマップをレーダー風のデザインにした（`paintRadarHeatmap()`、回る走査線） |
| 2026.10.7 | ゲーム画面のレーダー風ヒートマップから十字線と点線の輪を消した |
| 2026.10.7 | ゲーム画面のボードの右側にも、右上にラウンドスコアのグラフ、右下に Stats を出すようにした（`renderGameSidePanels()`、`chart.js` の `paintRoundScoreChart()`） |
| 2026.10.7 | ボードの左上に Awards のパネルを追加。右上のグラフと左上の Awards を、「全体表示」ボタン・直前の 1 投の表示と重ならない位置に下げた |
| 2026.10.7 | Rounds / Stats を両方隠して Input だけのときは、エリアのタイトル（Input）を出さないようにした（その分ボードが大きくなる） |
| 2026.10.7 | ボードを拡大したときは、ボードを置く場所いっぱいに広げ、横のパネルはボードの裏に隠れるようにした（`getBoardViewBox(svg)`） |
| 2026.10.8 | Android で端末の「戻る」を使うと、たまに画面の下に空白ができるのを直した（`html` の高さを `window.innerHeight` に合わせる。`fitViewportHeight()`） |
| 2026.10.8 | 設定画面に Layout Preview（カウントアップ画面の横・縦の配置とデータ画面のタブの並びの図）を追加。配置に関係する設定を変えるとすぐ反映する |
| 2026.10.8 | サイドメニューをグループ（Game / Utility / This Game）に分け、今いる画面のボタンを目立たせた |
| 2026.10.8 | サイドメニューを共通化し、各 HTML に直書きしていた中身を `core.js` の `renderSideMenu()` で作るようにした |
| 2026.10.8 | Service Worker が HTML を毎回サーバーに確かめて取るようにし、インストール時の先読みもブラウザの古いファイルを使わないようにした（更新直後に画面ごとに新旧が混ざるのを防ぐ） |
| 2026.10.8 | 01 を追加（`countup.html?game=01`、`game_01.js`）。点数 301〜1501・Open / Double / Master Out・ラウンドの上限 R5〜R20 を選べ、上がり率と上がるまでのダーツ数を表示する。データ画面はカウントアップの記録だけを出すようにした |
| 2026.10.8 | 01：バストしたときに画面の中央に「BUST」を出し、ヘッダーのラウンドにも BUST / OUT を出すようにした（Input だけの表示ではバストが分からなかったため） |
| 2026.10.8 | ボードの印（何投目か）の縁取りを SVG の単位で描くようにした（`vector-effect: non-scaling-stroke` だと iPad の Safari で、印を描き直したときに前の印の縁が線になって残ることがあったため） |
| 2026.10.8 | データ画面に Count-Up / 01 の切り替えを追加し、01 の記録（設定ごとの上がり率・上がるまでのダーツ数・推移・一覧）を見られるようにした（`data_01.js`） |
| 2026.10.8 | データ画面の 01 に、上がりナンバーの割合（Finish Numbers）と、80% スタッツから出したレーティングの目安を追加 |
| 2026.10.8 | レンジ（ブルの中心からの距離）の目安を追加。データ画面の Analysis に 50%・80% の円の半径と平均（mm）を出してヒートマップに円を重ね、ゲーム画面のレーダーにもこのゲームの R50 を出す（カウントアップのみ） |
| 2026.10.8 | データ画面の 01 を、カウントアップと同じレイアウト（右に History、左に Stats）・同じ部品（履歴カード・`.data-card`・レーティングのカード・グラフの枠）で出すようにした。スマホ縦の History / Stats の切り替え、フッターの Prev / Next も共通 |
| 2026.10.8 | データ画面の 01 に、ブル・インナーブル・トリプルの本数と割合を追加（全体と各ゲーム）。Finish Numbers のバーを全体に対する割合で描くようにした（同じ回数だと全部いっぱいに見えていた）。Recent 10 を Finish Rate (Last 10) に改名。スマホ縦で Stats を開いたときに 01 のグラフが描かれないのを直した |
| 2026.10.8 | データ画面の 01 の履歴カードに、カウントアップと同じ 20〜15 のトリプルの本数（Triple）を追加 |
| 2026.10.8 | データ画面の履歴カード（カウントアップ・01）を開くと、そのゲームのヒートマップを出すようにした（カウントアップは 50%・80% の円も） |
| 2026.10.8 | データ画面の履歴カード（カウントアップ・01）で、Awards を横幅いっぱいの段からトリプルの下（左の列）に移した（右の列はグラフとヒートマップ） |
| 2026.10.8 | レンジを DARTSLIVE の RANGE（直径 mm）に近い目安に変更（ばらつき σ の 2 倍の直径。ブル率からの推定も）。設定に Board Size（Soft 15.5 インチ / Steel 13.2 インチ）を追加し、mm の換算に使う |
| 2026.10.8 | 01 にも RANGE の目安を追加（データ画面の Stats・履歴カードのヒートマップ・ゲーム画面のレーダー）。上がりのダブル狙いを除くため、最初の点数の 80% を減らすまでの投だけで出す |
| 2026.10.8 | データ画面のグループビュー（Day / Week / Month / Year）のカードに Avg Range（ゲームごとの RANGE の平均）を追加。ブルモードがセパレートのゲームは含めない。そのためゲームの記録にブルモード（`bm`）を保存するようにした |
| 2026.10.8 | データ画面の 01 の Stats に Daily Range（直近 10 日の日ごとの RANGE の平均）を追加。ブルモードがセパレートのゲームは含めない |
| 2026.10.8 | クリケットを追加（`countup.html?game=cricket`、`game_cricket.js`、`lay_cricket.css`）。1 人で練習するスタンダードクリケット（20〜15・ブル、ラウンドの上限 R10 / R15 / R20）で、記入表・MPR・クローズまでのダーツ数・クリケットのアワードを出す。データ画面に Cricket の切り替えを追加（`data_cricket.js`。MPR の推移・クローズ率・数字ごとのマーク・DARTSLIVE の目安）。01 とクリケットの「次に入れる場所」の計算を `game_core.js` の `syncPositionFromState()` に共通化 |
| 2026.10.8 | クリケットのヘッダーの大きな数字を MPR から点に変更。ボードの横の記入表（Marks）を 2 段にして大きくした |
| 2026.10.8 | クリケットで、画面を開いた直後（ボードの作り直しのあと）にクリケットの数字以外が暗くならず、1 投入れるまで通常の色になっていたのを直した |
| 2026.10.8 | クリケットの記入表で、マークが付く前と後でマスの高さが変わっていたのを、最初から記号の分の高さを取るようにした |
| 2026.10.8 | クリケットで、ボードとレーダー（This Game）のクリケットの数字を分かりやすくした（狙う数字は区画の縁を光らせて数字を大きく明るく、クローズした数字は灰色で線、それ以外は暗く） |
| 2026.10.8 | メイン画面のレイアウトを更新。MAIN GAME（CountUp）と NEXT（01・Cricket）の分け方をやめ、GAMES に 3 つのゲームを同じ大きさのカードで並べ、それぞれの記録のまとめ（01 は上がり率など、Cricket は平均 MPR など）を出すようにした。UTILITY は横並び。画面画像（`menu_tablet.jpg` / `menu_phone.jpg`）を撮り直した |
| 2026.10.8 | クリケットのヘッダーの今のラウンドの文字が小さすぎた（`0.8em` が親の文字の大きさの基準になっていた）のを、カウントアップ・01 と同じ大きさにした |
| 2026.10.8 | データ画面にトップを追加（`data_hub.js`）。開いたときに、選んでいるゲームの成績のまとめ・見る画面（Games / Analysis / Day / Week / Month / Year）のカード・最近のゲームを出し、選んだ画面を開く。各画面からはヘッダーの「‹ Top」か端末の戻るでトップに戻る |
| 2026.10.8 | 設定画面の Layout Preview から DATA のタブの図を外し、横向きでは横幅いっぱいではなく左の列（半分の幅）に置いて、右の欄をスクロールしている間も上に止めて見せるようにした |
| 2026.10.8 | 設定画面の並びを変更。Layout Preview の右に Display（Game Panels）、下に Game を置き、プレビューを止める指定（sticky）はやめた |
| 2026.10.8 | お知らせ画面（Info）のタブ（すべて / 更新情報 / お知らせ / 更新予定）を、スクロールしても上に残るようにした。スマホでも縦に積まず横 1 列にした |
| 2026.10.8 | データ画面を Games と Analysis の 2 つに絞った。Day / Week / Month / Year は一旦お休み（フッターのタブ・トップのカード・設定の Data Tabs から外す。コードは残す）にし、日付はトップに練習した日のカレンダー（見るだけ。月の切り替えあり）を出すようにした |
| 2026.10.8 | データ画面のトップのカレンダーで、練習した日を押すとその日のゲーム（履歴カード）を出すようにした。データ画面の見出しを Statistics から Data に変更（メニューの名前に合わせる） |
| 2026.10.9 | 設定・お知らせ・データ画面のヘッダーの左上に「‹ Menu」（メインメニューへ戻る）を追加。データ画面は各画面では同じボタンが「‹ Top」。幅の狭いスマホでデータ画面のゲームの切り替えが 2 行に折り返すのを直した |
| 2026.10.9 | データ画面の Games の History を、Count-Up・01・Cricket の全ゲームを 1 本にまとめた一覧に変更（カードの見出しにゲームの種類の印。ページ送りも 1 つ）。01・クリケットの Stats は今のまま |
| 2026.10.9 | データ画面の Analysis では、ヘッダーのゲームの切り替えとフッター（ページ送り・タブ）を出さないようにした |
| 2026.10.9 | データ画面のフッターの Game / Analysis のタブを出さないようにした（見る画面はトップで選ぶ。フッターはページ送りだけ） |
| 2026.10.9 | データのトップのカレンダーで選んだ日に、日別メモ（コメント・タグ・画像）の表示と「Memo」ボタンを追加（Day 一覧がお休みの間もタグを付けられるように）。メモのある日はカレンダーに印 |
| 2026.10.10 | ボードを押している間に区画を明るくする方法を `filter: brightness()` から色の直接指定に変更（iPad の Safari で、離したあとに区画の端〔ブルの左端など〕が線になって残ることがあったため） |
| 2026.10.10 | データ画面を「記録」と「分析」に分けた。トップ（全ゲームのまとめ・History / Stats のカード・カレンダーと選んだ日のメモとゲーム。Recent Games はなくし、最後に練習した日を選んでおく）、History（全ゲームの一覧を 1 列〔広い画面は 2 列〕で。ゲームの種類で絞り込み）、Stats（ヘッダーで選んだゲームの成績。Count-Up はもとの Analysis も続けて出す）。ゲームの種類の切り替えは Stats だけに出す。設定画面の Data Tabs はなくした |
| 2026.10.10 | 履歴カードの見出しを「Game n」からゲームの種類の印だけに変更（番号は種類ごとの通し番号で、全ゲームの一覧では分かりにくかったため） |
| 2026.10.10 | データのトップのまとめ（Games・Days・This Month・Last Played）を、カードの上からヘッダーの右に移した |
| 2026.10.10 | データのトップを、横向きでは左（History / Stats のカード・カレンダー）と右（選んだ日のメモとゲーム）の 2 列にし、それぞれの中でスクロールするようにした |
| 2026.10.10 | 履歴カードをゲームの種類の色で色分け。データのトップのカレンダーの下に、選んだ日を含む週・月・年のまとめ（Summary。ゲームの種類ごとの数字と前の期間との差）を追加 |
| 2026.10.10 | タグの絞り込みを追加（History とデータのトップのカレンダーで共通。複数タグの OR / AND。カレンダーでは合う日を光らせ、合う日の一覧から移動できる） |
| 2026.10.10 | タグの絞り込みをトップのカレンダーから外し、Count-Up の Stats にタグ検索用のカレンダー（Tag Search。合う日の一覧と、合う日・それ以外の日の成績の比較）を追加。History の絞り込みと選択は共通 |
| 2026.10.10 | Tag Search のカレンダーを、タグがまだないときも最初から出すようにした |
| 2026.10.10 | Tag Search のカレンダーの日付を押しても、データのトップに移らないようにした（日付は見るだけ） |
| 2026.10.10 | データのトップの Summary を練習量だけの Practice（今週・今月・今年。今日が基準）に変更し、成績の推移は Stats の Period（`data_period.js`。ゲームの種類ごとに、直近 12 期間の平均の棒グラフと今の期間・前の期間の比較）に移した |
| 2026.10.10 | お休みしていた Day / Week / Month / Year のビュー（`data_grouped.js` / `data_detail.js`）・タグ集計・テストデータ削除の処理・使わなくなった CSS を削除し、日別メモは `data_notes.js` にまとめた。もとの機能から、その日の Bull / In-Bull / Triple の割合（トップの選んだ日）、メモの写真の表示（トップ。押すと大きく）、2 つの日の比較（Stats の Day Compare）を作り直した |
| 2026.10.10 | 全体の使われていないものを整理：どこからも呼ばれていない関数（`setupLinks()`〔`main.js` の `[data-link]` の処理と重複〕・`clearSessionsStorage()` / `clearSessionsFromDb()`・`getCricketMarkSymbol()`・`getSessionTotalAwards()`）、使われていない CSS（`.darts-block`・`.sub-value`・`.total-label`・`.divider`・`.stat-item`・`.award-row`・`.round-separator`・`iphone-mode` など）、設定の `dataTabs` を削除。ルートにあった `rating0907.gif`（PHOENIX のレーティング表）は `docs/images/rating_table.gif` に移して設計書から参照する |
| 2026.10.21 | 設定画面の横向きの 2 列を、列ごとに上に詰めて並べるようにした（グリッドの段の高さがそろって、右の列に隙間ができていたため） |
| 2026.10.21 | バックアップの声かけを追加（`backup_ui.js`）：前回のバックアップから記録が増えたらメニュー画面で保存を勧め、ワンタップで保存。最後にバックアップした日時を設定画面に表示、頻度を設定（Backup Reminder）で選べる。記録が 0 件のときは読み込みへの案内。`navigator.storage.persist()` でブラウザによる自動削除からの保護を頼む |
| 2026.10.21 | バックアップの声かけを、ゲーム数ではなく日付で出すように変更（1 日ごと〔初期値〕/ 7 日ごと / お知らせしない。練習中に何度も出ないよう、出すのは翌日以降。「あとで」はその日はもう出さない） |
| 2026.10.28 | データ保護：日別メモの写真を縮めて保存（長い辺 1280px の JPEG。保存済みの大きい写真も縮め直す）、メモを保存できなかったら知らせる。ゲームの記録を保存できなかったら画面に警告と [今すぐ保存] を出す（`darts:save-failed`） |
| 2026.10.29 | Stats の画面を見やすく：各欄をカードで囲み、スマホ縦以外は 2 列に並べる（グラフ・ヒートマップなどは 1 行）。見出しをデータのトップと同じ小さい大文字にそろえ、「レーティング参考値」は Rating に。01・クリケットはグラフを Awards の下に移した |
| 2026.10.30 | ヒートマップの期間をプルダウンからボタン（All / 30 Days / 7 Days / Today）に変更し、期間の中の推移の折れ線（RANGE / Bull % / 80% Circle。ゲーム・日・週ごと）を追加 |
| 2026.10.30 | バックアップの保存で、共有シートにタイトルを渡さないようにした（iOS の「ファイルに保存」で、ファイル名だけのテキストファイルが一緒に保存されていたため） |
| 2026.10.30 | Stats の期間 A/B の比較を作り直し（Period Compare）：Week / Month / 30 Days のボタン、A・B の平均・ゲーム数・日数と差、練習しなかった日を飛ばしてつなぐ線、横軸に A・B 両方の日付。Apply ボタンはなくした（日付を変えるとすぐ描き直す） |
| 2026.10.31 | データのトップのカレンダーに、写真を保存した日の印（青い四角。`.has-photo`）を追加。メモの印（黄色の丸）はコメント・タグがある日だけにし、カレンダーの下に印の説明を出す |
| 2026.10.31 | Stats の 01 にヒートマップを追加（Bull Aim / All Darts を切り替え。RANGE の欄をヒートマップのカードにまとめた。`renderZeroOneHeatmap()`） |
| 2026.11.6 | セッティングを追加（`gear.js`）：チップ・バレル・シャフト・フライトのパーツを登録し、データのトップで選んだ日のセッティングとして記録（前に使ったセッティングはワンタップ、新しいパーツはその場で登録）。今日はまだ投げていなくてもカレンダーで選べる。バックアップに含める（`BACKUP_VERSION` 3） |
| 2026.11.20 | 履歴カード（History・データのトップ）を開いたとき、いちばん下に Delete ボタンを追加（友達に試してもらったゲームなどを消せる。`confirmDeleteHistorySession()`） |
| 2026.11.27 | 設定に Board Color（Live / Phoenix）を追加。Phoenix はボード入力のボードを黒・クリームのシングルと赤・緑のダブル・トリプル（アウターブル赤・インナーブル黒）にする（`applyBoardColor()`） |
| 2026.12.3 | Board Color の Live を DARTSLIVE のボードの色に合わせた（シングルは黒と白、ダブル・トリプルは赤と青。数字は白） |
| 2026.12.3 | Board Size が Steel のときは、ボードの色をスティール用（Phoenix の色で、インナーブル赤・アウターブル緑）にする。そのあいだ設定の Board Color は選べない |
| 2026.12.4 | 実ブラウザのレビューの指摘を修正：パソコンでサイドメニューを開く「MENU」のつまみとキーボード操作、01 の BUST 表示を次の 1 投で消す、01 のバストしたラウンドをアワードに数えない（`getAwardRounds()`）、Period・ヒートマップの推移の縦軸の目盛りが同じ数字にならないように（`getAxisTickDigits()`）、History の絞り込みが 0 件のときのページ送りを「0 / 0」に、お知らせの予定を更新、01 の履歴カードの 80% Stats に説明、設定の Rounds が変えられない理由を表示 |
| 2026.12.25 | 今後の拡張予定に、Muse で記録していた案を追記（スマホ 2 台のカメラ入力と競合の状況、DARTSLIVE HOME 連携の却下、位置の可視化・分析側を強みにする方向、一般公開・料金と利用状況の計測の案） |
| 2026.12.29 | 練習モード（practice.html）を追加：フリースロー（ボード入力で位置を記録）とブル練（大きな 3 ボタン / ボード）。1 投ごとに保存し日付で区切る、何回でも戻せる Undo、Wake Lock。記録は日ごとに IndexedDB（`practice:YYYY-MM-DD`）。メイン画面・サイドメニュー・Android のショートカットに入口、データ画面のトップのカレンダーと選んだ日、Stats の Practice。バックアップに含める（`BACKUP_VERSION` 4）。`board_input.js` はタップの結果を `onBoardHit()` でも受け取れるようにした |
| 2026.12.29 | 練習モードにターゲット練習を追加（Cricket：20〜15・ブルを固定・順送り・ランダム / Number：1〜20・ブルとリングの指定。ボタンかボード入力。今のターゲットの今日のヒット率・トリプル率・ダブル率・3 投あたりのマーク。Stats の Practice にターゲットごとの表と「苦手」の印。1 投に `tg`・`rg` を足した） |
| 2026.12.29 | 練習モードに上がり目チャレンジを追加（`practice_checkout.js`）：残り点数を 3 投以内に上がれたら次へ、何回続けられるか。アウト方式は初期値 Master Out。連続成功 5 回ごとに出題の範囲が広がり、難しい数字も混ぜる。上がり方のヒント（ON / OFF。ヒントありの最高記録は分ける）。Stats の Practice に最高記録・段ごとの成功率・苦手な上がり目 |
| 2026.12.29 | 上がり目チャレンジにライフ制を追加：ルール Sudden（1 回の失敗で終わり）/ 3 Lives（3 回まで失敗でき、失敗しても次の数字へ）。1 投に `lv`（ライフの数）を足し、最高記録はルールごとに分ける（`computeCheckoutRun()` に lives、`getCheckoutBest()` にルール） |
| 2026.12.29 | 練習モードの Undo を今投げているラウンド（3 投。上がり目チャレンジは今の問題）までに制限（`notePracticeUndoRound()` / `getPracticeUndoTarget()`） |
| 2026.12.30 | 実ブラウザのテストの指摘を修正：上がり目チャレンジで上がった直後は Undo で戻せないように、ブル練・ターゲット練習の入力の初期値を Board に、メイン画面の Practice の入口を名前の下に今日の投数を出す形にした（パソコン幅で数字がはみ出していた） |
| 2026.12.30 | メイン画面：高さに余裕のあるスマホ横（RedMagic Astra などの Android タブレット）で、Practice の入口が 2 行になってゲームのカードが潰れていたのを修正。Practice の入口は 2 つずつ並べるのをスマホ縦だけにし、ゲームのカードはタブレットと同じく名前と数字の横並び、高さが足りないときはカードを潰さずページをスクロールさせる |
| 2026.12.30 | メイン画面：スマホ判定（スマホ・RedMagic Astra などの小さめの Android タブレット）では更新情報とお知らせを出さず（Utility の Info から見られる）、ゲームと練習の入口を画面いっぱいに。スマホ横はゲームのカードを名前と数字の横並びに。iPad・PC は今までどおり |
| 2026.12.30 | メイン画面のスマホ横（RedMagic Astra などの Android タブレットも）を、左にゲーム・右に練習（縦に 4 つ、名前と今日の投数の横並び）・下にユーティリティの配置に。余った高さはゲームと練習が使う |
| 2026.12.30 | メイン画面のバックアップの声かけ（「記録はまだありません」・保存のすすめ）をポップアップに。メニューの並びが声かけの有無で変わらないように。外を押すか閉じるで閉じ、アプリを開き直すまで出さない |
| 2026.12.30 | お知らせの「ベータ準備」をやめ、報告を歓迎する文だけを「ご意見」として残す（β テストは行わない方向に） |
| 2026.12.30 | メイン画面の下の表記「Darts Practice Beta 1」から Beta を外し「Darts Practice」に（β テストは行わない方向に。ほかにバージョン表記はない） |
| 2026.12.31 | 練習モードにシュートアウト・クリケットカウントアップを追加（`practice_games.js`。プロテストの種目の練習）：8 ラウンド × 3 投、ボード入力、開いたエリア・今のラウンドの狙いをボードで示す、JAPAN / LADIES の合格ラインまでの差、24 投で結果。メイン画面の Practice を 6 つに、Stats の Practice に成績 |
| 2026.12.31 | 練習モードにプロテストモードを追加（`practice_protest.js` / `practice_protest_ui.js`）：区分（JAPAN / JAPAN LADIES / PERFECT 男子 / PERFECT 女子）ごとの実技を Exam（本番の流れ）か Drill（種目ごと）で。01 はバスト・ラウンドの上限つきのレグ、合否と基準との差、Exam の合格 / 不合格。メイン画面の Practice の下に入口、Stats の Practice に区分ごとの合格率・種目ごとの成績 |
| 2026.12.31 | プロテストモードに合格率（Pass Rate）を表示：区分の種目ごと（Exam と Drill の全部のゲーム）と PERFECT の Exam（5 レグ）。ゲームの結果にもその種目の合格率。Exam の進み具合は種目ごとの挑戦の回数に |
| 2026.12.31 | 将来のアカウントに備え、記録に持ち主（プレイヤー ID）の欄を追加：ゲームの記録の `playerId`（保存時 `pl`）、練習モードの日ごとの記録の `pl`、バックアップの `playerId`（`BACKUP_VERSION` 5）。今は固定の `"local"`（`LOCAL_PLAYER_ID`）で、持っていない古い記録・古いバックアップも `"local"` として読む |
| 2026.12.31 | 利用状況の計測（GoatCounter）を最小構成で追加：トップページの閲覧数だけを公開先のホストで、同じタブの中では 1 回だけ数える。練習記録などは送らない。サイトコードは `index.html` の `GOATCOUNTER_CODE` の 1 か所（未定のため空＝計測しない）。お知らせと README に説明 |
| 2026.12.31 | GoatCounter のサイトコードを `dartspractice` に設定し、計測を始めた |
| 2027.1.1 | 練習の導線と設定を見直し：メイン画面の Practice を Free Throw / Training / Pro Test の 3 つにし、Bull / Target / Checkout / Shoot Out / Cricket CU は Training（`practice.html?mode=hub`）にグループごとのカード（一言説明・今日の量・代表の数字）で並べる。モードごとの設定（入力のしかた・ターゲット・上がり目チャレンジ・プロテストモードの区分など）は Today の行の Settings から開くポップアップへ。ヘッダーは今のモードの名前と戻る先（Training / Menu）。左の欄は中身だけスクロールし、Undo と重ならない。サイドメニュー・Android のショートカットも 3 つに |
| 2027.1.1 | スマホ縦の Pro Test で合格率が上の欄の下で切れていたのを修正：進み具合を横 1 列のタイル、合格率を 1 行にし、決まりの説明（設定のポップアップへ）・Recent などを省いて全部が見えるようにした |
| 2027.1.1 | メイン画面の Practice を Free Throw・Pro Test・Training の順にし、Training は「Training Menu ›」と中身の一覧（Today は出さない）に。色を Free Throw 緑・Pro Test 金・Training 青紫に分けた |
