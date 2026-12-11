<div align="center">

# Pandeer-chan Live2D Studio

**React 19 + TypeScript + ネイティブ WebGL2 メッシュ変形 + MediaPipe ローカル Web カメラ顔トラッキングで構築された、Cubism SDK 不要の軽量 Live2D バーチャルキャラクタースタジオ＆OBS 透過配信オーバーレイ。単一フォルダのプラグ＆プレイ型キャラクターパックと Nano Banana 3 対応 AI レイヤー自動分解 Agent Skill を内蔵しています。**

[![ライブデモ](https://img.shields.io/badge/Live%20Demo-オンライン体験-FF6B35?logo=cloudflare&logoColor=white)](https://pandeer-chan-live2d-studio.123vx.workers.dev)
[![X: @vonzoxo](https://img.shields.io/badge/X%20をフォロー-@vonzoxo-000000?logo=x&logoColor=white)](https://x.com/vonzoxo)
[![License: AGPL v3](https://img.shields.io/badge/コードライセンス-AGPL--3.0-blue.svg)](./LICENSE)
[![Assets: All Rights Reserved](https://img.shields.io/badge/オリジナル素材-All%20Rights%20Reserved-red.svg)](./ASSETS_LICENSE.md)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebGL2](https://img.shields.io/badge/レンダラー-WebGL2%20%2B%20Canvas2D-FF6B35)](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext)
[![MediaPipe](https://img.shields.io/badge/顔トラッキング-MediaPipe%20ローカル%20WASM-00A86B)](https://developers.google.com/mediapipe)

[English](./README.md) | [简体中文](./README.zh-CN.md) | **日本語** | [한국어](./README.ko.md)

</div>

---

## 🖼️ スクリーンショットギャラリー

![Pandeer-chan Live2D Studio Preview](./docs/preview.png)

| 17 レイヤー 2.5D 分解ビュー＆星目（`Pandeer-chan-Q`）<br/><sub>オリジナルキャラクター © [@vonzoxo](https://x.com/vonzoxo)・無断商用利用禁止</sub> | 星空ダークテーマ・日本語 UI（`DeepSeek-Maid`） |
| :---: | :---: |
| ![17レイヤー分解ビュー](./docs/preview-explode.png) | ![DeepSeekメイド星空日本語UI](./docs/preview-deepseek.png) |

| 桜ピンクテーマ・英語 UI・ワンクリック OBS スイッチ（`Claude-Ojou-sama`） |
| :---: |
| ![Claudeお嬢様桜ピンク英語UIとOBSスイッチ](./docs/preview-claude-obs.png) |

> **⚠️ デュアルライセンスおよびオリジナルキャラクター権利表記**
> - **ソースコード・WebGL2 エンジン・スクリプト・Agent Skill**：**[GNU AGPL-3.0](./LICENSE)** のもとで公開されています。コードを改変しネットワークサービスとして提供する場合は、改変後の完全なソースコードを AGPL-3.0 で公開する必要があります。
> - **オリジナルキャラクター `Pandeer-chan-Q` のアートワークおよびレイヤー素材**：著作権は **[vonzoxo](https://x.com/vonzoxo)** に帰属します（**All Rights Reserved**、詳細は [ASSETS_LICENSE.md](./ASSETS_LICENSE.md) を参照）。**AGPL-3.0 は適用されません。** 商用利用、レイヤー素材の単独抽出、VTuber 配信での流用、AI 学習、再配布は固く禁じられています。配信や公開用途では、ご自身のオリジナルまたは許諾済みのキャラクターパックに差し替えてご利用ください。

---

## ✨ 主な特長

| 機能 | 詳細 |
| --- | --- |
| 🎨 **Cubism SDK 不要のネイティブ WebGL2 エンジン** | 重い 3D ライブラリや Cubism ランタイムに依存せず、純粋な HTML5 Canvas2D + WebGL2 GPU 三角形メッシュで 60〜120 FPS の滑らかな描画を実現。 |
| 🌀 **2.5D 球面首振り＆髪揺れ物理** | `head_face` 20×20 球面投影メッシュと前髪・耳・角・後ろ髪の Z 深度視差、さらに多周波自然風・バネ慣性チェーン・マウスなぞり髪揺らしに対応。 |
| 😆 **12 種類の豊富な表情＆部位リアクション** | 10 層モジュラー顔合成（白目／瞳クリッピング／動的まぶた／パラメトリック口／カラー眉）により、12 表情・部位クリック・連続なでなで・Web Audio 効果音を提供。 |
| 📷 **100% ローカル MediaPipe カメラ顔トラッキング** | ブラウザ内の WebAssembly で完全ローカル推論し、映像は一切外部送信されません。頭部 3 軸回転・左右独立まばたき＆ウィンク・リップシンク・眉上げをリアルタイム同期。 |
| 📺 **OBS Studio 透過オーバーレイソース（`5174`）** | UI なしの純粋透過キャンバスを専用ポートで配信。SSE + `BroadcastChannel` により Studio（`5173`）の操作と顔トラッキングをゼロ遅延でミラーリング。 |
| 🎭 **単一フォルダ・プラグ＆プレイ型キャラクターパック** | `public/characters/<ID>/` にフォルダを置くだけで Studio と OBS の両方に自動認識（**TypeScript の編集・再ビルド不要**）。最小 4 層からフル 25 枚 PNG まで柔軟に対応。 |
| 🤖 **Nano Banana 3 対応 AI 自動パーツ分解 Skill 内蔵** | Windows / macOS / Linux 全プラットフォーム対応の Agent Skill（`.agents/skills/nb3-live2d-character-creator/`）で、1 枚の立ち絵から 4 言語・12 表情パックを自動構築。 |
| 🌐 **日・英・中・韓 4 言語ネイティブ対応** | 画面 UI だけでなく、各キャラクターのセリフ・表情名・レイヤー名まで 4 言語をリアルタイム切替可能。 |

---

## 🏗️ 技術アーキテクチャ

```mermaid
flowchart LR
  subgraph Input["リアルタイム入力"]
    Mouse["マウス視線追従 / クリック部位<br/>連続なでなで＆髪なぞり"]
    Cam["ローカル Web カメラ<br/>MediaPipe FaceLandmarker WASM"]
    UI["Studio コントロールパネル<br/>12 表情 / アクション / 風力 / 展開表示"]
  end

  subgraph Data["単一フォルダキャラクターパック (public/characters/<ID>/)"]
    JSON["character.json<br/>rig アンカー · layers · hairMeshes · 12 表情 · 4 言語"]
    PNGs["ピクセル整列済み透過 RGBA レイヤー<br/>(4〜25 枚の独立 PNG)"]
  end

  subgraph Engine["コア描画・物理エンジン (src/engine/)"]
    Rig["Live2DEngine.ts<br/>バネ減衰キネマティクス · 2.5D 視差<br/>頭身適応 faceScale · 10 層顔合成"]
    GPU["WebGLHairMesh.ts<br/>GPU 三角メッシュ変形 · 球面頭部シェーダー<br/>多周波自然風＆毛束慣性"]
    SFX["SoundFX.ts<br/>アセット不要の Web Audio 効果音シンセ"]
  end

  subgraph Output["デュアル出力"]
    Studio["Studio キャンバス (Port 5173)<br/>4 テーマ背景 + レイヤー分解ビューア"]
    OBS["OBS 透過配信ソース (Port 5174)<br/>SSE + BroadcastChannel リアルタイム同期"]
  end

  Mouse --> Rig
  Cam -->|"FaceTracker.ts"| Rig
  UI --> Rig
  JSON --> Rig
  PNGs --> Rig
  PNGs --> GPU
  Rig <--> GPU
  Rig --> SFX
  Rig --> Studio
  UI -->|"POST /api/obs/sync"| OBS
  Cam -->|"リアルタイム FaceRigInput"| OBS
```

### コアエンジンの設計ポイント

1. **WebGL2 + Canvas2D ハイブリッドパイプライン（`src/engine/Live2DEngine.ts` & `WebGLHairMesh.ts`）**
   - **2.5D 球面頭部投影**：`head_face`・`hair_bangs`・`hair_side_left`・`hair_side_right` を 3D 球面メッシュ（`sphereHead: true`、レイヤー別 `sphereZBias`）へ投影。顔を左右上下に振ると前髪が自然に手前を滑り、耳・角・髪飾り・後ろ髪に奥行きのある視差が生まれます。
   - **GPU 髪＆尻尾メッシュ物理**：変形対象パーツを密な三角メッシュ（例：後ろ髪 `18×22`）に分割し、根元固定（`rootPin`）・外縁振幅ブースト（`outerBoost`）・多周波の風・カーソル通過による物理干渉を実現。
   - **頭身比自動スケール（`faceScale`）**：`headSphere.rx / 182` に応じてまばたき幅・まぶた支点（`cy - 10 * faceScale`）・眉・チーク・涙・星目・口形状を自動スケーリングするため、**デフォルメ 2.5 頭身**（`Pandeer-chan-Q`）から **7 頭身アニメ立ち絵**（`DeepSeek-Maid`・`Claude-Ojou-sama`）まで同一エンジンで美しく動作します。
   - **10 層ダイナミック顔合成**：`head_sclera` → `eye_mask_left/right` でクリップされた `iris_left/right` → `eyelid_left/right` → `eyelash_left/right` → プロシージャル多色眉 → `mouth_closed`／パラメトリック開口 → 表情エフェクトの順に合成。

2. **ディレクトリ構成**
   ```text
   pandeer-chan-live2d-studio/
   ├── public/characters/                 # プラグ＆プレイ型キャラクターパック
   │   ├── index.json                     # キャラクター一覧（dev / OBS で自動検出にも対応）
   │   ├── character.schema.json          # JSON Schema（検証・補完用）
   │   ├── Pandeer-chan-Q/                # Q版パンディアちゃん（17 レイヤー / 25 PNG）
   │   ├── DeepSeek-Maid/                 # DeepSeekメイド（15 レイヤー / 23 PNG）
   │   └── Claude-Ojou-sama/              # Claudeお嬢様（10 レイヤー / 18 PNG）
   ├── src/
   │   ├── engine/                        # Live2DEngine / WebGLHairMesh / FaceTracker / SoundFX
   │   ├── characters/                    # 型定義・動的レジストリ・多言語マージ
   │   ├── components/                    # ステージ・操作パネル・OBS ビュー・切替 UI
   │   ├── hooks/useFaceTracking.ts       # カメラ制御・キャリブレーション・テレメトリ
   │   └── i18n/                          # zh / en / ja / ko の UI 辞書
   ├── scripts/obs-server.mjs             # OBS 専用 HTTP + SSE 同期サーバー（5174）
   ├── public/_headers                    # Cloudflare Workers キャッシュ＆WASM MIME 設定
   ├── wrangler.jsonc                     # Cloudflare Workers Git 連携デプロイ設定
   └── .agents/skills/nb3-live2d-character-creator/
       ├── SKILL.md                       # Nano Banana 3 による 6 段階自動分解ワークフロー
       ├── references/                    # レイヤー仕様・12 表情仕様・プロンプト＆JSON テンプレート
       └── scripts/                       # 依存ゼロのクロスプラットフォーム抜色・顔分離・検証スクリプト
   ```

---

## 🚀 インストール＆クイックスタート

### 動作環境
- **Node.js >= 18**（`npm` 同梱）
- WebGL2 対応のモダンブラウザ（顔トラッキング利用時は Web カメラ）

### 1. クローン＆依存パッケージ導入
```bash
git clone https://github.com/vonzoxo/pandeer-chan-live2d-studio.git
cd pandeer-chan-live2d-studio
npm install
```

### 2. Studio ワークベンチ起動（デフォルト `http://127.0.0.1:5173/`）
```bash
npm run dev
```
- URL パラメータ例：
  - `?character=Claude-Ojou-sama`（`Pandeer-chan-Q` / `DeepSeek-Maid` / 独自 ID）
  - `?lang=ja`（`zh` | `en` | `ja` | `ko`）

### 3. 画面内スイッチで OBS 透過ソースをワンクリック起動（`http://127.0.0.1:5174/`）
- **別ターミナル不要！** Studio（`5173`）左パネルの **`📺 OBS ソース`** を開き、**「OBS サーバーを起動 (5174)」** スイッチを ON にするだけです。
- 初回起動時に `dist/` が未生成なら自動ビルドされ、スイッチを OFF または Studio 終了時に `5174` も安全に停止します。
- *（Studio なしで単体起動したい場合のみ `npm run build && npm run obs` も利用可能です。）*

> **ホットロード対応**：`5173`（Studio）と `5174`（OBS）はいずれも `public/characters/` をリアルタイム参照するため、新しいキャラクターパックを追加しても**再ビルド不要**です。

### 4. Cloudflare Workers へデプロイ（Git リポジトリ連携）
[`wrangler.jsonc`](./wrangler.jsonc)・[`public/_headers`](./public/_headers)・オフライン同梱の MediaPipe WASM（`public/mediapipe/`）を設定済みです：
1. リポジトリを GitHub / GitLab にプッシュします。
2. Cloudflare ダッシュボードで **Workers & Pages → アプリケーションを作成 → Git リポジトリからインポート** を選択します。
3. ビルド設定：
   - **ビルドコマンド**：`npm run build`
   - **デプロイコマンド**：`npx wrangler deploy`
4. HTTPS 上で Studio・3 キャラクター・4 言語切替・ローカル Web カメラ顔トラッキングがそのまま動作します*（オンライン環境では OBS ソースは「ローカル限定」案内を自動表示します）*。

---

## 🎭 同梱ショーケースキャラクター

| キャラクター ID | 表示名 | 頭身・スタイル | レイヤー / PNG | 権利区分 |
| --- | --- | --- | :-: | --- |
| `Pandeer-chan-Q` | Q版-潘迪酱 | 2.5 頭身 SD レッサーパンダ鹿娘 | 17 層 / 25 PNG | オリジナル © [vonzoxo](https://x.com/vonzoxo)（All Rights Reserved） |
| `DeepSeek-Maid` | DeepSeekメイド | 6.5 頭身 クジラ耳ロング髪メイド | 15 層 / 23 PNG | 非公式ファンメイド・オープンソースデモ |
| `Claude-Ojou-sama` | Claudeお嬢様 | 7 頭身 純人間クラシカルお嬢様 | 10 層 / 18 PNG | 非公式ファンメイド・オープンソースデモ |

---

## 😆 12 種類のダイナミック表情＆インタラクション

フルパックでは **12 種類の表情**（さらに Web カメラ時は片目 **ウィンク** に対応）を滑らかなバネ補間と専用セリフ付きで切り替えられます。

| No. | 表情 ID | 表情名 | 演出・アニメーション詳細 |
| :-: | --- | --- | --- |
| 1 | `default` | 😊 微笑み（通常） | 穏やかな微笑み・自然な自動まばたき・呼吸・視線追従 |
| 2 | `happy` | 😆 満面の笑顔 | 弧を描く笑顔目（`^ ^`）・大きく開いた笑い口・チーク |
| 3 | `surprised` | 😮 驚き | 瞳孔収縮・跳ね上がった眉・小さな O 字口・驚き記号 |
| 4 | `confused` | ❓ 疑問 | 左右非対称の疑問眉・首かしげ・小さな口・`?` マーク |
| 5 | `thinking` | 💭 思考 | 斜め上を見つめる思案目線・思考眉・`...` 吹き出し |
| 6 | `smug` | 😏 得意顔 | 半眼の自信笑顔・ニヤリ口・キラリ＆鼻息エフェクト |
| 7 | `shy` | 😳 照れ | 濃いピンクチーク＋斜線テレ線・恥ずかしそうな伏し目 |
| 8 | `aggrieved` | 🥺 しょんぼり | 困り八の字眉・しょんぼり口・うるうる涙アニメーション |
| 9 | `sleepy` | 😴 ねむねむ | 重たく垂れたまぶた・あくび口・ふわふわ `Zzz` 表示 |
| 10 | `serious` | 😤 真剣 | 引き締まった眉・真っ直ぐな視線ロック・きりっと閉じた口 |
| 11 | `angry` | 💢 おこ | 鋭い怒り眉・開いた抗議口・脈打つ怒りマーク（`💢`） |
| 12 | `delighted` | 🤩 感激 | きらめく金色の**星型ハイライト瞳**・明るい笑顔・弾む演出 |

### ステージインタラクション
- **ヒットゾーンクリック**：頭・ほっぺ・耳・角・髪飾り／鈴・袖・尻尾・ドレスをクリックすると、部位別の揺れ・効果音・セリフが再生されます。
- **連続なでなで**：頭の上を長押しして左右になでると、目を細めて喜びながらハートエフェクトが浮かびます。
- **髪なぞり物理**：カーソルで髪や尻尾をサッと撫でると、WebGL2 メッシュが物理的に揺らぎます。
- **レイヤー分解ビューア（`0%–100%`）**：スライダーで全レイヤーを空間展開し、チェックボックスで各層の透過エッジや構造を確認できます。

---

## 📷 ローカル MediaPipe Web カメラ顔トラッキング

1. Studio（`5173`）左上の **「ローカル面捕を開始」** をクリックします。
2. カメラ使用を許可すると、`@mediapipe/tasks-vision` の `FaceLandmarker` が **ブラウザ内の WebAssembly で 100% ローカル実行**されます（映像はサーバー送信ゼロ）。
3. 正面を向いた状態で **「姿勢リセット」** を押すと基準姿勢がキャリブレーションされます。
4. 頭部 3 軸（Yaw / Pitch / Roll）、左右独立まばたき＆ウィンク、連続リップシンク、眉上げ、視線をリアルタイムにキャラクターへ反映し、極簡ワイヤーフレームプレビューと物理メーターで状態を確認できます。

---

## 📺 OBS Studio 透過配信ソース連携（`5174`）

> **⚠️ ローカル環境限定**：Cloudflare Pages / Workers などの**オンライン環境では OBS ソースは利用できません**。ローカル実行（`npm run dev`）でのみ有効です。

`scripts/obs-server.mjs` はポート **`5174`** で完全に背景透過・UI 非表示の配信用ページを提供し、Studio（`5173`）と **SSE（`/api/obs/stream`）+ `BroadcastChannel`** で即時同期します。

### 設定手順
1. Studio（`npm run dev`）を起動し、左パネルの **`📺 OBS ソース`** → **「OBS サーバーを起動 (5174)」** を ON にします（別ターミナル不要）。
2. プリセット（`全身透過` / `バストアップ` / `グリーンバック`）を選んで **「OBS URL をコピー」** をクリックします。
3. **OBS Studio** でソース `+` → **「ブラウザ」** を追加：
   - **URL**：コピーした URL（例：`http://127.0.0.1:5174/`）
   - **幅 × 高さ**：`864 × 1152`（全身）または `900 × 900`（バストアップ）
   - **FPS**：`60`
   - カスタム CSS は空欄のままで完全透過になります。
4. Studio（`5173`）側で表情・アクション・風力・キャラクター切替・カメラ顔トラッキングを操作すると、OBS 側へそのままリアルタイム反映されます。*（CLI 単体起動が必要な場合は `npm run build && npm run obs` も引き続き使用できます。）*

### OBS URL クエリパラメータ

| パラメータ | デフォルト | 使用例 | 説明 |
| --- | --- | --- | --- |
| `character` | `index.json` 既定 | `?character=Claude-Ojou-sama` | 起動時に表示するキャラクター ID を指定 |
| `zoom` | `1` | `?zoom=1.35` | バストアップ／上半身拡大倍率 |
| `offsetY` | `0` | `?offsetY=120` | 拡大時の上下フレーミング調整（px） |
| `bg` | `transparent` | `?bg=green` / `?bg=blue` | 透過の代わりに `#00FF00` / `#0000FF` クロマキー背景を使用 |
| `shadow` | `0` | `?shadow=1` | 足元の地面影を表示 |

> **バストアップ透過例**：`http://127.0.0.1:5174/?character=DeepSeek-Maid&zoom=1.45&offsetY=180`

---

## 🤖 内蔵 AI 自動パーツ分解 Agent Skill（`nb3-live2d-character-creator`）

リポジトリ内の [`.agents/skills/nb3-live2d-character-creator/SKILL.md`](./.agents/skills/nb3-live2d-character-creator/SKILL.md) に、**Windows / macOS / Linux 完全対応**の自動パーツ分解・パッケージング Skill を同梱しています。

> **⚠️ Nano Banana 3 推奨・非対応モデル警告**
> **最適なピクセル固定整列・グリーン／マゼンタ残りゼロの抜色・画風維持・12 表情の一貫性を得られるのは Nano Banana 3（`gemini-nano-banana-3`）のみです。** 他の画像生成モデルでは品質を保証できないため、本 Skill は実行前にモデルを自動確認し、Nano Banana 3 以外が検出された場合は必ずユーザーへ警告を表示します。

### 6 段階の自動化フロー
1. **ID 検証＆パーツ解析**：`^[A-Za-z_-]+$` 形式のキャラクター ID を確認し、配色に応じたクロマキー色（緑／マゼンタ／青）を選定。存在しない尻尾や獣耳は作らず、キャラ固有の部位のみ分解。
2. **Nano Banana 3 レイヤー分離＆12 表情シート生成**：隠れた首・肩・後ろ髪を補完しながらピクセル固定の原画レイヤーと 6×2 表情集を生成。
3. **物理線形クロマキー抜色（`vlahos_matting.mjs`）**：依存ゼロの Node.js スクリプトで 1〜3 px の繊細な毛先を保ったままフリンジゼロの RGBA PNG を抽出。
4. **10 層顔パーツ自動分離（`extract_face_parts.mjs`）**：開眼画像と白目画像の差分解析により瞳・アイマスク・まつ毛・まぶた・口を自動抽出し、`rig` 座標も計測。
5. **4 言語 `character.json` 作成**：`zh / en / ja / ko` の 4 言語フルセット（UI ラベル・表情・アクション・セリフ）を生成。
6. **検証＆インデックス自動登録（`validate_pack.mjs`）**：
   ```bash
   node .agents/skills/nb3-live2d-character-creator/scripts/validate_pack.mjs <ID> --generate-manifest --register
   ```

### 呼び出し例
Antigravity などの Agent Skill 対応ツールで本プロジェクトを開き、立ち絵を添付して次のように依頼します：

> `/nb3-live2d-character-creator` を使ってこのイラストを Live2D キャラクターパックに分解・パッケージしてください。キャラクター ID：`Sakura-Maid`、表示名：`桜メイド`

---

## 📜 ライセンスおよび著作権

| 対象範囲 | ライセンス | 許可事項 | 制限・禁止事項 |
| --- | --- | --- | --- |
| **ソースコード・WebGL2 エンジン・スクリプト・Skill** | **[GNU AGPL-3.0](./LICENSE)** | 学習・改変・配布・コントリビュート | 改変版をネットワークサービスとして提供する場合、**改変後の全ソースコードを AGPL-3.0 で公開**し著作権表示を保持すること |
| **オリジナル `Pandeer-chan-Q` キャラクター素材・レイヤー PNG** | **All Rights Reserved** © [vonzoxo](https://x.com/vonzoxo)（[ASSETS_LICENSE.md](./ASSETS_LICENSE.md)） | 本リポジトリ同梱状態でのローカル非商用プレビューのみ | **商用利用禁止**・レイヤー単独抽出禁止・VTuber 配信流用禁止・AI 学習禁止・再配布禁止 |
| **デモ用パック（`DeepSeek-Maid`、`Claude-Ojou-sama`）** | **非公式ファンメイド・オープンソースデモ**（[ASSETS_LICENSE.md](./ASSETS_LICENSE.md)） | 学習・テスト・頭身比適応デモ用途 | **DeepSeek・Anthropic とは一切無関係の非公式デモ**であり、商標は各権利者に帰属します。商用利用や公式なりすましは禁止 |

---

<div align="center">

Made with ❤️ by **[vonzoxo](https://x.com/vonzoxo)**

</div>
