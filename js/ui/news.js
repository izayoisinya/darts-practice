const INFO_CONTENT = {
  updates: [
    {
      date: "2026/04/09",
      badge: "機能改善",
      text: "データ保存を IndexedDB 優先に変更し、保存容量を拡張しました。"
    },
    {
      date: "2026/04/09",
      badge: "UI",
      text: "設定画面に保存状況（件数・保存先・容量概算）を追加しました。"
    },
    {
      date: "2026/04/10",
      badge: "UI",
      text: "メインメニューに更新情報/お知らせブロックを追加しました。"
    },
    {
      date: "2026/09/30",
      badge: "機能追加",
      text: "設定画面にデータの書き出し・読み込み（バックアップ）を追加しました。別の端末への記録の移行にも使えます。"
    },
    {
      date: "2026/10/05",
      badge: "機能追加",
      text: "カウントアップの入力をダーツボード形式にできるようになりました。設定画面の Input Style で Board を選ぶと、刺さった場所をタップして入力できます。"
    },
    {
      date: "2026/10/06",
      badge: "機能追加",
      text: "データ画面に Analysis タブ（タグ別のスコア散布図・期間比較）を追加しました。設定画面で、カウントアップ画面の Rounds / Stats と、データ画面のタブの表示・非表示を選べます。"
    },
    {
      date: "2026/10/07",
      badge: "機能追加",
      text: "ボード入力を 2 本指で拡大（最大 4 倍）・移動できるようになりました。拡大を元に戻すタイミングは設定画面の Board Zoom で選べます。"
    },
    {
      date: "2026/10/07",
      badge: "機能追加",
      text: "カウントアップ画面で 3 本指を左にスワイプすると、最後の 1 投を取り消せるようになりました（戻るボタンと同じ）。"
    },
    {
      date: "2026/10/07",
      badge: "設定",
      text: "3 本指スワイプで戻る向き（Undo Swipe）と、ボード入力のときの戻るボタンの表示（Board Undo Button）を設定画面で選べるようになりました。"
    },
    {
      date: "2026/10/07",
      badge: "UI",
      text: "カウントアップ画面の合計スコアの右に、今のラウンドの各ダーツの得点を表示するようにしました。"
    },
    {
      date: "2026/10/07",
      badge: "保存仕様",
      text: "ゲームの記録に 1 投ごとの刺さった場所を保存するようになりました（ボード入力のときは位置も）。今後のヒートマップなどの分析に使います。"
    },
    {
      date: "2026/10/07",
      badge: "機能追加",
      text: "データ画面の Analysis タブにヒートマップを追加しました。ボード入力で入れた投の刺さった位置の分布と、よく刺さった場所の割合を表示します。"
    },
    {
      date: "2026/10/07",
      badge: "設定",
      text: "カウントアップの入力の初期値をダーツボードにしました。ボタンで入力したいときは、設定画面の Input Style で Buttons を選んでください。"
    },
    {
      date: "2026/10/07",
      badge: "UI",
      text: "サイドメニューが右からすべって出るようになり、画面の右端から左へスワイプしても開けるようになりました（右へスワイプで閉じます）。"
    },
    {
      date: "2026/10/07",
      badge: "UI",
      text: "メイン画面の更新情報を新しい 4 件にし、Android タブレットでも画面に収まるようにしました。3 本指スワイプの「戻る」が Android で効きにくいのを直しました。"
    },
    {
      date: "2026/10/07",
      badge: "機能追加",
      text: "カウントアップ画面のヘッダーに出ている今のラウンドの数字をタップすると、その 1 投を消せるようになりました。"
    },
    {
      date: "2026/10/07",
      badge: "UI",
      text: "各画面の左右の余白をそろえました。Android ではサイドメニューを開くスワイプを、画面の右端から少し内側で始めても開けるようにしました。"
    },
    {
      date: "2026/10/07",
      badge: "機能追加",
      text: "ボード入力で横向きのとき、ボードの横に空きがあれば（Rounds・Stats を非表示にしたときなど）、左下にこのゲームのヒートマップを表示するようにしました。"
    },
    {
      date: "2026/10/07",
      badge: "UI",
      text: "ゲーム画面のこのゲームのヒートマップをレーダー風のデザインにしました。"
    },
    {
      date: "2026/10/07",
      badge: "機能追加",
      text: "ボードの横に空きがあるとき、右上にラウンドスコアのグラフ、右下に Stats も表示するようにしました（左下はこのゲームのヒートマップ）。"
    },
    {
      date: "2026/10/07",
      badge: "機能追加",
      text: "ボードの横に空きがあるとき、左上にこのゲームのアワードも表示するようにしました。右上のグラフが「全体表示」ボタンと重ならないようにしました。"
    },
    {
      date: "2026/10/07",
      badge: "UI",
      text: "ゲーム画面で Input エリアだけを表示しているときは、「Input」の見出しを出さないようにしました（その分ボードが大きくなります）。"
    },
    {
      date: "2026/10/07",
      badge: "UI",
      text: "ボードを 2 本指で拡大したときは、ボードが入力エリアいっぱいに広がるようにしました（横のパネルはボードの裏に隠れます）。"
    },
    {
      date: "2026/10/08",
      badge: "修正",
      text: "Android で端末の「戻る」を使ったとき、画面の下に空白ができることがあったのを直しました。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "設定画面のいちばん上に、画面の配置のプレビューを追加しました。入力形式や表示するエリア・タブを変えると、ゲーム画面とデータ画面のタブがどうなるかがすぐ分かります。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "サイドメニューを Game・Utility などのグループに分け、今いる画面が分かるようにしました。"
    },
    {
      date: "2026/10/08",
      badge: "修正",
      text: "アップデート直後に、画面によって新しい表示と古い表示が混ざることがあったのを直しました。"
    },
    {
      date: "2026/10/08",
      badge: "新ゲーム",
      text: "01 を追加しました。301〜1501 の点数、Open / Double / Master Out、ラウンドの上限（R5〜R20）を選べます。上がり率と上がるまでのダーツ数も表示します（データ画面での 01 の記録の表示は今後対応します）。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "01 でバストしたときに、画面の中央に「BUST」を表示し、ヘッダーのラウンドにも BUST / OUT を出すようにしました。"
    },
    {
      date: "2026/10/08",
      badge: "修正",
      text: "iPad などで、ボードの印（何投目か）の下に線が残って表示されることがあったのを直しました。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "データ画面の右上で Count-Up / 01 を切り替えられるようにしました。01 では設定ごとの上がり率・上がるまでのダーツ数の推移・ゲームの一覧を見られます。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "データ画面の 01 に、上がりナンバーの割合と、80% スタッツから出したレーティングの目安（DARTSLIVE / PHOENIX）を追加しました。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "レンジ（ブルの中心からの距離）の目安を追加しました。データ画面の Analysis で、半分・8 割の投が入る円の半径と平均を mm で表示します。ゲーム画面のレーダーにも、このゲームの値を出します（カウントアップのみ）。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "データ画面の 01 の表示を、カウントアップと同じレイアウト・デザインにそろえました（右に History、左に Stats。スマホ縦は History / Stats の切り替え）。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "データ画面の 01 に、ブル・インナーブル・トリプルの本数と割合を追加しました。上がりナンバーのバーが全部いっぱいに見えていたのを直しました。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "データ画面の 01 の履歴カードにも、カウントアップと同じ 20〜15 のトリプルの本数を表示するようにしました。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "データ画面の履歴カード（カウントアップ・01）を開くと、そのゲームのヒートマップが見られるようになりました。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "データ画面の履歴カードで、アワードをトリプルの下に並べるようにしました。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "レンジを DARTSLIVE の RANGE（ブルのまわりのまとまりを直径 mm で表したもの）に近い目安で出すようにしました。ブル率からの推定も表示します。設定画面で使っているボードの大きさ（Soft / Steel）を選べます。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "01 にも RANGE（ブルのまわりのまとまりの目安）を出すようにしました。上がりのダブル狙いを除くため、最初の点数の 80% を減らすまでの投から出します。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "データ画面の Day / Week / Month / Year のカードに Avg Range（ゲームごとの RANGE の平均）を追加しました。ブルモードがセパレートのゲームは平均に含めません。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "データ画面の 01 の Stats に Daily Range（日ごとの RANGE の平均）を追加しました。ブルモードがセパレートのゲームは含めません。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "クリケットを追加しました。20〜15 とブルをクローズするまでの練習で、記入表・MPR・クローズまでのダーツ数・アワードを表示します。データ画面の Cricket で記録（MPR の推移・クローズ率・数字ごとのマーク）も見られます。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "クリケットのヘッダーに点を出すようにしました（MPR は Stats に表示）。ボードの横の記入表を 2 段にして大きくしました。"
    },
    {
      date: "2026/10/08",
      badge: "修正",
      text: "クリケットを開いた直後、1 投入れるまでボードがクリケットの色分けにならないことがあったのを直しました。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "クリケットの記入表（Marks）で、マークが付いてもマスの大きさが変わらないようにしました。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "クリケットで、ボードとこのゲームのヒートマップ（レーダー）のクリケットの数字を分かりやすくしました。まだクローズしていない数字は明るく、クローズした数字は線を引いて表示します。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "メイン画面のレイアウトを更新しました。CountUp・01・Cricket を同じ大きさで並べ、それぞれの記録のまとめ（平均スコア・上がり率・平均 MPR など）を表示します。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "クリケットのヘッダーに出る今のラウンド（T20 など）の文字を、カウントアップ・01 と同じ大きさにしました。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "データ画面にトップを追加しました。開くと成績のまとめと、見る画面（Games / Analysis / Day / Week / Month / Year）を選ぶカード、最近のゲームが出ます。各画面からは左上の「‹ Top」で戻れます。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "設定画面の Layout Preview を半分の幅にし、設定をスクロールしている間も見えるようにしました。データ画面のタブの図は外しました。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "設定画面の並びを変えました。Layout Preview の右に Display（表示エリアの切り替え）、下に Game を置き、プレビューを見ながら切り替えられます。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "Info 画面のタブ（すべて / 更新情報 / お知らせ / 更新予定）を、スクロールしても上に残るようにしました。"
    },
    {
      date: "2026/10/08",
      badge: "UI",
      text: "データ画面を Games と Analysis の 2 つに絞りました。Day / Week / Month / Year は一旦お休みにし、トップに練習した日のカレンダーを表示します。"
    },
    {
      date: "2026/10/08",
      badge: "機能追加",
      text: "データ画面のカレンダーで、練習した日を押すとその日のゲームが見られるようになりました。データ画面の見出しを Data に変えました。"
    },
    {
      date: "2026/10/09",
      badge: "UI",
      text: "設定・Info・データ画面の左上に「‹ Menu」ボタンを付け、メインメニューに戻れるようにしました。"
    },
    {
      date: "2026/10/09",
      badge: "UI",
      text: "データ画面の Games の History を、Count-Up・01・Cricket の全ゲームを新しい順に並べた 1 つの一覧にしました。カードの見出しの印でゲームの種類が分かります。"
    },
    {
      date: "2026/10/09",
      badge: "UI",
      text: "データ画面の Analysis では、右上のゲームの切り替えと下のフッターを出さないようにしました（左上の「‹ Top」で戻れます）。"
    },
    {
      date: "2026/10/09",
      badge: "UI",
      text: "データ画面の下にあった Game / Analysis のタブをなくしました。見る画面はデータのトップで選びます。"
    },
    {
      date: "2026/10/09",
      badge: "機能追加",
      text: "データのトップのカレンダーで日付を選ぶと、その日のメモ・タグが表示され、「Memo」ボタンで書き込めるようになりました。メモのある日はカレンダーに黄色い印が付きます。タグは Analysis のタグ別散布図の色分けに使われます。"
    },
    {
      date: "2026/10/10",
      badge: "修正",
      text: "iPad でボードをタップしたあと、ブルの横などに縦の線が残ることがあったのを直しました。"
    },
    {
      date: "2026/10/10",
      badge: "UI",
      text: "データ画面を「記録（History）」と「分析（Stats）」に分けて整理しました。トップは全ゲームの練習のまとめとカレンダー、History は全ゲームの一覧（ゲームの種類で絞り込み）、Stats はゲームの種類ごとの成績です。Count-Up のヒートマップ・タグ別の散布図・期間の比較は Stats にまとめました。"
    },
    {
      date: "2026/10/10",
      badge: "UI",
      text: "データ画面の履歴の見出しを、ゲームの番号（Game 8 など）をやめてゲームの種類だけにしました。"
    },
    {
      date: "2026/10/10",
      badge: "UI",
      text: "データ画面のトップの練習のまとめ（ゲーム数・練習した日数・今月のゲーム数・最後に遊んだ日）をヘッダーの右に移し、画面を広く使えるようにしました。"
    },
    {
      date: "2026/10/10",
      badge: "UI",
      text: "データ画面のトップを、横向きでは左に History / Stats とカレンダー、右に選んだ日のゲームを並べるようにしました。右のゲームの一覧をスクロールしても、左のカレンダーはそのまま見えます。"
    },
    {
      date: "2026/10/10",
      badge: "機能追加",
      text: "データ画面のトップのカレンダーの下に、週・月・年のまとめ（Summary）を追加しました。選んだ日を含む期間の、ゲームの種類ごとの成績と前の期間との差が見られます。履歴のカードはゲームの種類ごとに色分けしました。"
    },
    {
      date: "2026/10/10",
      badge: "機能追加",
      text: "日別メモのタグで絞り込めるようになりました。データ画面のトップのカレンダーではタグの付いた日が光り、History ではその日のゲームだけを出します。タグを 2 つ以上選ぶと OR / AND を選べます。"
    },
    {
      date: "2026/10/10",
      badge: "UI",
      text: "タグの絞り込みは、データのトップから Stats（Count-Up）の「Tag Search」に移しました。タグ検索用のカレンダーで付いた日を探せて、タグの付いた日とそれ以外の日の成績も比べられます。History の絞り込みはそのまま使えます。"
    },
    {
      date: "2026/10/10",
      badge: "UI",
      text: "Stats の Tag Search のカレンダーを、タグをまだ付けていなくても最初から表示するようにしました。"
    },
    {
      date: "2026/10/10",
      badge: "UI",
      text: "Stats の Tag Search のカレンダーで日付を押しても、データのトップに移らないようにしました。"
    },
    {
      date: "2026/10/10",
      badge: "機能追加",
      text: "Stats に「Period」を追加しました。週・月・年ごとの平均（Count-Up は PPD、01 はダーツ数、Cricket は MPR）の推移を棒グラフで見られ、今の期間と前の期間の差も出ます。データのトップのまとめは練習量（Practice：今週・今月・今年の練習日数とゲーム数）だけにしました。"
    },
    {
      date: "2026/10/10",
      badge: "機能追加",
      text: "データのトップでカレンダーの日付を選ぶと、その日の Bull / In-Bull / Triple の割合と、メモの写真（押すと大きく表示）が出るようになりました。Stats（Count-Up）には 2 つの日を比べる「Day Compare」を追加しました。"
    },
    {
      date: "2026/10/10",
      badge: "UI",
      text: "使われなくなっていた Day / Week / Month / Year の画面とタグ集計を削除しました（日付・期間・タグは、データのトップ・Stats の Period・Tag Search で見られます）。"
    },
    {
      date: "2026/10/10",
      badge: "UI",
      text: "アプリ全体で使われていなかったプログラムと見た目の指定を整理しました（動きは変わりません）。"
    },
    {
      date: "2026/10/21",
      badge: "UI",
      text: "設定画面（横向き）の右の列にあった隙間をなくし、上に詰めて並べるようにしました。"
    },
    {
      date: "2026/10/21",
      badge: "機能追加",
      text: "前回のバックアップから記録が増えると、メニュー画面で「今すぐ保存」を勧めるようにしました（ワンタップでファイルに保存）。設定画面に最後にバックアップした日時を表示し、お知らせの頻度も選べます。記録がないときは、バックアップから戻す方法を案内します。"
    },
    {
      date: "2026/10/21",
      badge: "UI",
      text: "バックアップのお知らせを 1 日ごと（設定で 7 日ごとにも変えられます）にしました。練習中に何度も出ることはなく、翌日以降にメニュー画面で 1 回だけお知らせします。"
    },
    {
      date: "2026/10/28",
      badge: "修正",
      text: "日別メモの写真を小さくして保存するようにしました（写真が大きいと保存できる容量がすぐいっぱいになっていたため。保存済みの写真もデータ画面を開いたときに小さくします）。メモや記録を保存できなかったときは、画面に知らせを出してバックアップの保存を勧めます。"
    },
    {
      date: "2026/10/29",
      badge: "UI",
      text: "データ画面の Stats を見やすくしました。項目ごとに枠で囲み、タブレットや横向きでは 2 列に並べます（グラフやヒートマップは横いっぱい）。"
    },
    {
      date: "2026/10/30",
      badge: "機能追加",
      text: "データ画面のヒートマップに推移のグラフを追加しました。RANGE・ブル率・8 割が入る円が、Today はゲームごと、7 Days・30 Days は日ごと、All は週ごとにどう変わったかを見られます。期間の選択もプルダウンからボタンにして押しやすくしました。"
    },
    {
      date: "2026/10/30",
      badge: "修正",
      text: "iPad・iPhone でバックアップを「ファイルに保存」したとき、バックアップのファイルと一緒に「テキスト」という小さなファイルが保存されていたのを直しました（そのファイルは消して大丈夫です）。"
    },
    {
      date: "2026/10/30",
      badge: "UI",
      text: "Stats の期間の比較（Period Compare）を見やすくしました。今週と先週・今月と先月・直近 30 日とその前をボタンで選べ、2 つの期間の平均スコアと差を数字でも出します。グラフは練習しなかった日で途切れないようにし、横軸に両方の日付を出します。"
    },
    {
      date: "2026/10/31",
      badge: "UI",
      text: "データのトップのカレンダーで、写真を保存した日に青い四角の印を付けました（メモ・タグのある日は今までどおり黄色の丸）。"
    },
    {
      date: "2026/10/31",
      badge: "機能追加",
      text: "データ画面の Stats の 01 にヒートマップを追加しました。ブルを狙う場面の投だけ（Bull Aim）と、上がりのダブルなども含めた全部の投（All Darts）を切り替えて見られます。"
    },
    {
      date: "2026/11/06",
      badge: "機能追加",
      text: "セッティングを記録できるようにしました。データのトップでカレンダーの日を選び「+ Setting」から、チップ・バレル・シャフト・フライトを登録します。前に使ったセッティングはワンタップで選べ、新しいパーツはその場で名前を入れて登録できます。今日はまだ投げていなくても選べます。セッティングはバックアップにも含まれます。"
    },
    {
      date: "2026/11/20",
      badge: "機能追加",
      text: "ゲームの記録を削除できるようにしました。History やデータのトップで履歴カードを開くと、いちばん下に Delete ボタンが出ます（確認のあと削除。元には戻せません）。"
    },
    {
      date: "2026/11/27",
      badge: "機能追加",
      text: "設定に Board Color を追加しました。Live（今までの色）と Phoenix（黒・クリームのシングルに赤・緑のダブル・トリプル）から、ボード入力のボードの色を選べます。"
    },
    {
      date: "2026/12/03",
      badge: "UI",
      text: "ボード入力のボードの色 Live を、DARTSLIVE のボードの色（シングルは黒と白、ダブル・トリプルは赤と青）に合わせました。"
    },
    {
      date: "2026/12/03",
      badge: "UI",
      text: "設定の Board Size を Steel にしたときは、ボード入力のボードをスティールボードの色（黒・クリームと赤・緑。インナーブルは赤、アウターブルは緑）にするようにしました。"
    },
    {
      date: "2026/12/04",
      badge: "修正",
      text: "パソコンでゲーム画面のメニュー（Main Menu・Reset Game など）を開けなかったのを直しました（右端の「MENU」を押すと開きます。Esc で閉じます）。01 の BUST の表示が次のラウンドまで残る・バストしたラウンドが Low Ton などのアワードに数えられる・データが 1 件のときに Period のグラフの目盛りが同じ数字になる、などの細かい点も直しました。"
    },
    {
      date: "2026/12/29",
      badge: "機能追加",
      text: "練習モード（Practice）を追加しました。始める・終える操作なしで、1 投ごとに自動で記録します。フリースロー（ボードで刺さった位置を記録）と、ブル練（インブル / アウターブル / 外れ の大きなボタン。ボード入力にも切り替え可）から選べます。練習中は画面が消えません。記録はデータ画面のトップのカレンダーと、Stats の Practice で見られます。"
    },
    {
      date: "2026/12/29",
      badge: "機能追加",
      text: "練習モードにターゲット練習（Target）を追加しました。クリケットナンバー（20〜15・ブルを固定・順番・ランダムで）か、好きな数字（リングの指定もできるので上がり目のダブル練習にも）を狙って、ヒット率・トリプル率・3 投あたりのマーク数を記録します。データ画面の Stats の Practice で、ターゲットごとの成績と苦手な数字が見られます。"
    },
    {
      date: "2026/12/29",
      badge: "機能追加",
      text: "練習モードに上がり目チャレンジ（Checkout）を追加しました。出題された残り点数を 3 投以内に上がれたら次の数字へ、何回続けて上がれるかに挑戦します。続けるほど出題の範囲が広がり難しくなります。アウト方式は Master Out（Open / Double にも変更可）、上がり方のヒントも出せます（ヒントありの記録は別に残します）。"
    },
    {
      date: "2026/12/29",
      badge: "機能追加",
      text: "上がり目チャレンジにライフ制（3 Lives）を追加しました。3 回まで失敗でき、失敗しても次の数字へ進みます。3 回失敗するまでに何問上がれるかに挑戦します。1 回の失敗で終わる今までのルールは Sudden として選べ、最高記録はルールごとに分けて残します。"
    },
    {
      date: "2026/12/29",
      badge: "修正",
      text: "練習モードの Undo で、いくらでも前の投げまで戻せてしまっていたのを、今投げているラウンド（3 投。上がり目チャレンジは今の問題）までに変えました。"
    }
  ],
  notice: [
    {
      date: "案内",
      badge: "ベータ準備",
      text: "現在ベータ公開に向けた最終調整中です。表示崩れや操作しにくい箇所の報告を歓迎します。"
    },
    {
      date: "注意",
      badge: "保存仕様",
      text: "保存容量は端末とブラウザにより差があります。重要データは定期的なバックアップを推奨します。"
    }
  ],
  plan: [
    {
      date: "予定",
      badge: "01",
      text: "01 の記録の分析（ラウンドごとの残り・上がりに使ったダブルなど）を増やす予定です。"
    },
    {
      date: "予定",
      badge: "分析",
      text: "セッティング（チップ・バレル・シャフト・フライト）ごとに成績を絞り込んで比べられるようにする予定です。"
    },
    {
      date: "予定",
      badge: "ゲーム",
      text: "Half-it・Shoot-out などの練習ゲームを追加する予定です。"
    }
  ]
}

function createInfoItemHtml(item) {
  return `
    <li class="info-item info-card">
      <div class="info-head">
        <span class="info-date">${item.date}</span>
        <span class="info-badge">${item.badge}</span>
      </div>
      <p class="info-text">${item.text}</p>
    </li>
  `
}

function renderInfoList(targetId, items) {
  const el = document.getElementById(targetId)
  if (!el) return
  const safeItems = Array.isArray(items) ? items : []
  el.innerHTML = safeItems.map(createInfoItemHtml).join("")
}

function switchInfoTab(target) {
  const tabs = document.querySelectorAll(".info-tabs button")
  const panels = document.querySelectorAll(".tab-panel")

  tabs.forEach(tab => {
    const active = tab.dataset.tab === target
    tab.classList.toggle("active", active)
    tab.setAttribute("aria-selected", active ? "true" : "false")
  })

  panels.forEach(panel => {
    const active = panel.dataset.panel === target
    panel.classList.toggle("active", active)
    if (active) panel.removeAttribute("hidden")
    else panel.setAttribute("hidden", "hidden")
  })
}

// 更新情報を日付の新しい順に並べる（同じ日付なら、あとに書いた方を上に）
function getUpdatesNewestFirst() {
  return INFO_CONTENT.updates
    .map((item, index) => ({ item, index }))
    .sort((a, b) => b.item.date.localeCompare(a.item.date) || b.index - a.index)
    .map(({ item }) => item)
}

// メイン画面の更新情報は新しい方から数件だけ出す（全件はお知らせ画面）
const MAIN_UPDATES_LIMIT = 4

function initMainInfoSections() {
  renderInfoList("mainUpdatesList", getUpdatesNewestFirst().slice(0, MAIN_UPDATES_LIMIT))

  const list = document.getElementById("mainUpdatesList")
  if (list && INFO_CONTENT.updates.length > MAIN_UPDATES_LIMIT) {
    list.insertAdjacentHTML("afterend",
      `<button type="button" class="info-more" onclick="location.href = 'news.html'">すべての更新情報（${INFO_CONTENT.updates.length} 件）</button>`)
  }
  renderInfoList("mainNoticesList", INFO_CONTENT.notice)
}

function initNewsPage() {
  const updates = getUpdatesNewestFirst()

  const allItems = [
    ...updates.map(item => ({ ...item, badge: `更新情報 / ${item.badge}` })),
    ...INFO_CONTENT.notice.map(item => ({ ...item, badge: `お知らせ / ${item.badge}` })),
    ...INFO_CONTENT.plan.map(item => ({ ...item, badge: `更新予定 / ${item.badge}` }))
  ]

  renderInfoList("allList", allItems)
  renderInfoList("updatesList", updates)
  renderInfoList("noticeList", INFO_CONTENT.notice)
  renderInfoList("planList", INFO_CONTENT.plan)

  const tabs = document.querySelectorAll(".info-tabs button")
  if (!tabs.length) return

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      switchInfoTab(tab.dataset.tab)
    })
  })

  switchInfoTab("all")
}

document.addEventListener("DOMContentLoaded", () => {
  initMainInfoSections()
  initNewsPage()
})
