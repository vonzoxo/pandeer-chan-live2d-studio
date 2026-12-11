<div align="center">

# Pandeer-chan Live2D Studio

**基于 React 19 + TypeScript + 原生 WebGL2 网格变形 + MediaPipe 纯本地摄像头面捕打造的轻量级 Live2D 虚拟形象交互工作台与 OBS 无背景透明直播源，内置单目录即插即用角色包架构与跨平台 Nano Banana 3 AI 自动拆图 Agent Skill。**

[![在线体验](https://img.shields.io/badge/Live%20Demo-在线体验-FF6B35?logo=cloudflare&logoColor=white)](https://pandeer-chan-live2d-studio.123vx.workers.dev)
[![X: @vonzoxo](https://img.shields.io/badge/关注作者%20X-@vonzoxo-000000?logo=x&logoColor=white)](https://x.com/vonzoxo)
[![License: AGPL v3](https://img.shields.io/badge/代码协议-AGPL--3.0-blue.svg)](./LICENSE)
[![Assets: All Rights Reserved](https://img.shields.io/badge/原创形象版权-All%20Rights%20Reserved-red.svg)](./ASSETS_LICENSE.md)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebGL2](https://img.shields.io/badge/渲染引擎-WebGL2%20%2B%20Canvas2D-FF6B35)](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext)
[![MediaPipe](https://img.shields.io/badge/面捕推理-MediaPipe%20纯本地%20WASM-00A86B)](https://developers.google.com/mediapipe)

[English](./README.md) | **简体中文** | [日本語](./README.ja.md) | [한국어](./README.ko.md)

</div>

---

## 🖼️ 效果预览图集

![Pandeer-chan Live2D Studio Preview](./docs/preview.png)

| 17 独立层 2.5D 爆炸视图与星星眼（`Q版-潘迪酱`）<br/><sub>原创形象声明：版权归属 [@vonzoxo](https://x.com/vonzoxo)，未授权禁止商用</sub> | 星空夜暗色主题 · 日语界面（`DeepSeek女仆`） |
| :---: | :---: |
| ![17 层爆炸视图](./docs/preview-explode.png) | ![DeepSeek女仆星空夜日语界面](./docs/preview-deepseek.png) |

| 樱花粉主题 · 英文界面 · 页面一键 OBS 开关弹窗（`claude大小姐`） |
| :---: |
| ![claude大小姐樱花粉英文界面与OBS开关](./docs/preview-claude-obs.png) |

> **⚠️ 开源协议与原创角色版权声明**
> - **项目源码、WebGL2 引擎、脚本与 Agent Skill**：基于 **[GNU AGPL-3.0](./LICENSE)** 开源。若修改代码并对外提供网络/网页服务，必须同样按 AGPL-3.0 公开全部修改后的源码。
> - **原创虚拟形象 `Pandeer-chan-Q` 美术与图层资产**：版权归 **[vonzoxo](https://x.com/vonzoxo)** 所有（**All Rights Reserved**，详见 [ASSETS_LICENSE.md](./ASSETS_LICENSE.md)），**不适用 AGPL-3.0**。严禁任何商用、单独提取图层素材、套皮直播、视频盈利、AI 训练或二次分发。如需直播、公开发布或商用，请替换为自己原创或已获授权的角色包。

---

## ✨ 核心特性一览

| 核心能力 | 详细说明 |
| --- | --- |
| 🎨 **零重型依赖原生 WebGL2 引擎** | 不依赖 Live2D Cubism SDK 或 Three.js，纯原生 HTML5 Canvas2D + WebGL2 GPU 三角网格变形，轻松稳定 60–120 FPS。 |
| 🌀 **2.5D 球面透视扭头与发丝物理** | `head_face` 20×20 球面投影网格 + 前刘海/耳部/鹿角/后发前后景深视差，搭配多频自然阵风、弹簧惯性链与鼠标划过拨动发丝。 |
| 😆 **完整 12 种动态表情 + 全身互动** | 10 层面部模块化渲染（眼白/瞳孔遮罩/动态眼皮/睫毛/参数化嘴型/程序化染色眉），支持部位点击反馈、持续摸摸头与 Web Audio 合成音效。 |
| 📷 **纯本地 MediaPipe 摄像头面捕** | 全程在浏览器本地 WASM 推理，画面绝不上传任何服务器；实时同步头部三轴旋转、左右眼独立眨眼/Wink、连续口型同步与抬眉。 |
| 📺 **OBS 无背景透明直播源（`5174`）** | 独立纯净透明展示页，与 Studio 控制端（`5173`）通过 SSE + `BroadcastChannel` 零延迟联动，支持特写缩放与绿/蓝幕回退。 |
| 🎭 **单目录即插即用角色包** | 只需放入 `public/characters/<ID>/`，**无需修改任何 TypeScript 代码、无需重新编译**，Studio 与 OBS 自动发现加载；兼容极简 4 层到完整 25 张 PNG 角色。 |
| 🤖 **内置 Nano Banana 3 自动拆图 Skill** | 全平台（Windows / macOS / Linux）零 npm 依赖脚本，上传一张立绘即可按规范拆解为透明图层 + 12 表情 + 四语完整角色包。 |
| 🌐 **中 / 英 / 日 / 韩四语原生支持** | 控制台界面与角色专属台词、表情标签、图层名称支持一键四语实时切换。 |

---

## 🏗️ 技术架构

```mermaid
flowchart LR
  subgraph Input["实时输入层"]
    Mouse["鼠标视线追踪 / 点击热区<br/>持续摸头 & 划动拨发"]
    Cam["本地摄像头<br/>MediaPipe FaceLandmarker WASM"]
    UI["Studio 控制台面板<br/>12 表情 / 动作 / 风力 / 爆炸视图"]
  end

  subgraph Data["单目录角色包 (public/characters/<ID>/)"]
    JSON["character.json<br/>rig 骨骼锚点 · layers · hairMeshes · 12 表情 · 四语台词"]
    PNGs["全画幅对齐透明 RGBA 图层<br/>(4 ~ 25 张独立部件 PNG)"]
  end

  subgraph Engine["核心渲染与物理引擎 (src/engine/)"]
    Rig["Live2DEngine.ts<br/>弹簧阻尼动力学 · 2.5D 景深视差<br/>自适应 faceScale · 10 层面部合成"]
    GPU["WebGLHairMesh.ts<br/>GPU 三角网格变形 · 球面扭头着色器<br/>多频自然阵风与发丝惯性"]
    SFX["SoundFX.ts<br/>零素材 Web Audio 音效合成器"]
  end

  subgraph Output["双端输出"]
    Studio["Studio 工作台 (端口 5173)<br/>4 种背景主题 + 分层爆炸检视"]
    OBS["OBS 透明直播源 (端口 5174)<br/>SSE + BroadcastChannel 实时联动"]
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
  Cam -->|"实时 FaceRigInput"| OBS
```

### 核心引擎设计亮点

1. **WebGL2 + Canvas2D 混合管线（`src/engine/Live2DEngine.ts` & `WebGLHairMesh.ts`）**
   - **2.5D 球面扭头投影**：将 `head_face`、`hair_bangs`、`hair_side_left`、`hair_side_right` 映射到三维曲面网格（`sphereHead: true`，分层配置 `sphereZBias`）。扭头时前刘海自然超前于面部滑动，耳朵、鹿角、发饰与后发同步产生立体景深视差。
   - **GPU 发丝与尾巴飘动网格**：每个可变形图层切分为高密度三角网格（如后发 `18×22`），通过发根锚定（`rootPin`）、外侧发尾摆幅增益（`outerBoost`）、多频阵风叠加与鼠标交互拨动力场实现丝滑飘动。
   - **跨头身比自适应缩放（`faceScale`）**：引擎基于 `headSphere.rx / 182` 自动按比例缩放眨眼幅度、眼皮枢轴（`cy - 10 * faceScale`）、程序化眉毛、腮红、眼泪、星星眼与参数化嘴型——无论 **2.5 头身 Q 版**（`Pandeer-chan-Q`）还是 **6.5–7 头身二次元立绘**（`DeepSeek-Maid`、`Claude-Ojou-sama`）都能开箱即用。
   - **10 层面部动态合成**：按 `head_sclera` → 经 `eye_mask_left/right` 裁切的 `iris_left/right`（视线追踪） → `eyelid_left/right` → `eyelash_left/right` → 程序化多色渐变眉 → `mouth_closed` / 参数化张嘴口型 → 表情特效贴层顺序合成。

2. **项目目录结构**
   ```text
   pandeer-chan-live2d-studio/
   ├── public/characters/                 # 单目录即插即用角色包仓库
   │   ├── index.json                     # 角色索引（开发服与 OBS 同时支持自动扫描新目录）
   │   ├── character.schema.json          # JSON Schema（字段校验与编辑器补全）
   │   ├── Pandeer-chan-Q/                # Q版-潘迪酱（17 独立层 / 25 张 PNG）
   │   ├── DeepSeek-Maid/                 # DeepSeek女仆（15 独立层 / 23 张 PNG）
   │   └── Claude-Ojou-sama/              # claude大小姐（10 独立层 / 18 张 PNG）
   ├── src/
   │   ├── engine/
   │   │   ├── Live2DEngine.ts            # 主物理、骨骼运动学与 12 表情渲染核心
   │   │   ├── WebGLHairMesh.ts           # WebGL2 网格变形与 2.5D 球面扭头着色器
   │   │   ├── FaceTracker.ts             # MediaPipe FaceLandmarker 本地 WASM 封装
   │   │   └── SoundFX.ts                 # Web Audio 程序化互动音效
   │   ├── characters/
   │   │   ├── types.ts                   # 角色配置、骨骼锚点与多语言类型定义
   │   │   └── registry.ts                # 运行时动态加载与四语合并器
   │   ├── components/                    # 舞台画布、控制面板、OBS 视图、切换器组件
   │   ├── hooks/useFaceTracking.ts       # 摄像头生命周期、归零校准与实时遥测
   │   └── i18n/                          # 中 / 英 / 日 / 韩四语界面词条
   ├── scripts/obs-server.mjs             # OBS 独立透明源 HTTP + SSE 同步服务（5174）
   ├── public/_headers                    # Cloudflare Workers 静态缓存与 WASM MIME 规则
   ├── wrangler.jsonc                     # Cloudflare Workers 来自 Git 仓库零配置部署文件
   └── .agents/skills/nb3-live2d-character-creator/
       ├── SKILL.md                       # 6 阶段 Nano Banana 3 Live2D 拆图全流程指南
       ├── references/                    # 图层规范、12 表情规范、Prompt 模板、JSON 模板
       └── scripts/                       # 全平台零依赖抠图、五官拆解与角色包校验脚本
   ```

---

## 🚀 安装与快速开始

### 环境要求
- **Node.js >= 18**（自带 `npm`）
- 支持 WebGL2 的现代浏览器（Chrome / Edge / Firefox / Safari；使用面捕需配备摄像头）

### 1. 克隆仓库并安装依赖
```bash
git clone https://github.com/vonzoxo/pandeer-chan-live2d-studio.git
cd pandeer-chan-live2d-studio
npm install
```

### 2. 启动 Studio 交互工作台（默认 `http://127.0.0.1:5173/`）
```bash
npm run dev
```
- 支持常用 URL 参数：
  - `?character=Pandeer-chan-Q`（可切换 `DeepSeek-Maid`、`Claude-Ojou-sama` 或任意自定义 ID）
  - `?lang=zh`（支持 `zh` | `en` | `ja` | `ko`）

### 3. 页面一键开启 OBS 透明直播源（`http://127.0.0.1:5174/`）
- **无需另开终端！** 在 Studio（`5173`）左侧点击 **`📺 OBS 源`** → 打开 **「启动 OBS 透明源 (5174)」** 开关即可。
- 首次开启若尚未构建 `dist/` 会自动完成构建；关闭开关或退出 Studio 时会自动清理 `5174` 进程，一键复制「全身透明 / 半身特写 / 绿幕模式」地址即可粘贴进 OBS。
- *（可选独立命令行模式：若不想启动 Studio 仅单独跑 5174，也可执行 `npm run build && npm run obs`。）*

> **热加载提示**：`5173`（Studio）与 `5174`（OBS）均直接实时读取磁盘上的 `public/characters/` 目录，新增或更新角色包后刷新页面即可生效，**无需重新编译**。

### 4. 部署到 Cloudflare Workers（来自 Git 仓库）
项目已内置 [`wrangler.jsonc`](./wrangler.jsonc)、[`public/_headers`](./public/_headers) 以及本地离线 MediaPipe 模型（`public/mediapipe/`）：
1. 将仓库推送至 GitHub / GitLab。
2. 在 Cloudflare 控制台点击 **Workers 和 Pages → 创建应用程序 → 来自 Git 仓库** 并连接仓库。
3. 填写构建配置：
   - **构建命令**：`npm run build`
   - **部署命令**：`npx wrangler deploy`
4. 上线后 Studio 全部功能、3 个内置角色、四语切换与本地摄像头面捕均可在 HTTPS 下开箱即用*（线上环境点开 `📺 OBS 源` 会自动提示「仅限本地启用」）*。

---

## 🎭 内置展示角色包

顶部角色切换器自带 3 套不同风格与头身比的完整 12 表情 / 四语角色包：

| 角色 ID | 显示名称 | 风格与头身比 | 独立层 / PNG 数 | 版权定位 |
| --- | --- | --- | :-: | --- |
| `Pandeer-chan-Q` | Q版-潘迪酱 | 2.5 头身 Q 版小熊猫鹿娘 | 17 层 / 25 PNG | 原创形象 © [vonzoxo](https://x.com/vonzoxo)（保留全部版权） |
| `DeepSeek-Maid` | DeepSeek女仆 | 6.5 头身鲸鱼耳长发女仆 | 15 层 / 23 PNG | 粉丝向非官方开源演示角色 |
| `Claude-Ojou-sama` | claude大小姐 | 7 头身纯人类古典礼服大小姐 | 10 层 / 18 PNG | 粉丝向非官方开源演示角色 |

---

## 😆 12 种丰富表情与互动体验

完整角色包默认支持 **12 种动态表情**（摄像头面捕模式下额外支持单眼 **Wink**），全部采用弹簧阻尼平滑过渡，并搭配角色四语专属台词：

| 序号 | 表情 ID | 中文名称 | 视觉与动画细节 |
| :-: | --- | --- | --- |
| 1 | `default` | 😊 微笑常态 | 柔和常态微笑、自然随机眨眼、呼吸起伏与鼠标视线跟随 |
| 2 | `happy` | 😆 开心大笑 | 弯弯月牙笑眼（`^ ^`）、开怀大笑嘴型、暖色腮红 |
| 3 | `surprised` | 😮 惊讶 | 瞳孔微缩、高挑眉弓、精致 O 形张嘴、漫画惊讶符号 |
| 4 | `confused` | ❓ 疑惑 | 高低不对称疑惑眉、微微歪头、好奇小嘴、问号气泡 |
| 5 | `thinking` | 💭 思考 | 斜上方凝视思索眼神、轻蹙眉、浮动思考省略号气泡 |
| 6 | `smug` | 😏 得意 | 半眯自信笑眼、上扬嘴角、高光星芒 + 得意白气特效 |
| 7 | `shy` | 😳 害羞 | 大面积柔焦红晕 + 斜线害羞纹、微眯羞涩眼神 |
| 8 | `aggrieved` | 🥺 委屈 | 下垂八字委屈眉、撇嘴委屈口型、晶莹泪光动画 |
| 9 | `sleepy` | 😴 困倦 | 沉重半闭/全闭眼皮、轻柔打哈欠、飘动 `Zzz` 睡眠图标 |
| 10 | `serious` | 😤 认真 | 坚定平直眉型、专注眼神锁定、端庄抿嘴 |
| 11 | `angry` | 💢 生气 | 锐利倒八字怒眉、张口生气质问、跳动青筋符号 |
| 12 | `delighted` | 🤩 惊喜 | 闪耀金色**星星眼高光**、灿烂喜悦笑容、轻盈雀跃 |

### 舞台互动玩法
- **部位热区点击**：点击头顶、脸颊、耳朵、鹿角、发饰/铃铛、手臂泡泡袖、尾巴或裙摆，均可触发对应部件弹性抖动、Web Audio 音效与角色台词。
- **持续按住「摸摸头」**：在角色头顶按住并左右轻揉，会触发眯眼享受、飘出爱心粒子与专属撒娇台词。
- **鼠标划动拨发**：鼠标直接划过长发或尾巴，可实时拨动对应区域的 WebGL2 发丝网格。
- **图层爆炸视图（`0%–100%`）**：拖动滑块将角色全部独立层在空间中展开，并支持逐层勾选显隐，方便检视抠图边缘与层级结构。
- **4 种舞台背景主题**：暖日棚、樱花粉、星空夜、透明网格检视。

---

## 📷 纯本地 MediaPipe 摄像头实时面捕

1. 点击 Studio（`5173`）左上角 **「开启本地面捕」** 按钮。
2. 授予浏览器摄像头权限——基于 `@mediapipe/tasks-vision` 的 `FaceLandmarker` **100% 在本地浏览器 WASM 运行**，视频画面绝不上传任何服务器。
3. 端正面向屏幕点击 **「归零校准」**，即可标定自然基准姿态。
4. **支持实时捕捉维度**：
   - 头部 3 轴姿态旋转（左右转头 Yaw / 点头抬头 Pitch / 歪头 Roll）
   - 左眼、右眼独立开合度监测与单眼 **Wink** 识别
   - 连续张嘴口型同步（实时跟随说话开合）
   - 抬眉检测与视线方向联动
   - 内置极简荧光绿线框实时监视窗与右侧物理参数动态进度条

---

## 📺 OBS Studio 无背景透明直播源接入

> **⚠️ 仅限本地启用**：线上/云端部署环境（如 Cloudflare Pages / Workers）下 **OBS 源不可用**，该功能仅支持在本地运行本项目（`npm run dev`）时启用。

项目内置独立轻量的 `scripts/obs-server.mjs`（默认端口 **`5174`**），输出纯透明、无任何控制台 UI 的角色画面，并通过 **SSE（`/api/obs/stream`）+ `BroadcastChannel`** 与 Studio（`5173`）实时同步。

### 接入步骤
1. 启动 Studio（`npm run dev`），点击左侧 **`📺 OBS 源`** 打开弹窗，拨动 **「启动 OBS 透明源 (5174)」** 开关（无需另开终端手动运行命令）。
2. 选择预设（`全身透明` / `半身特写` / `绿幕模式`）并点击 **「复制 OBS 地址」**。
3. 打开 **OBS Studio** → 来源点击 `+` → 添加 **「浏览器」**：
   - **URL**：粘贴复制好的地址（如 `http://127.0.0.1:5174/`）
   - **宽度 / 高度**：推荐 `864 × 1152`（全身）或 `900 × 900`（半身特写）
   - **帧率**：`60`
   - 自定义 CSS 留空即可（页面原生锁定真透明背景）。
4. 在 Studio（`5173`）切换表情、触发动作、调节风力、切换角色或开启摄像头面捕，**OBS 画面将零延迟同步**！*（若需独立无头运行 5174，也保留了 `npm run build && npm run obs` 命令行方式。）*

### OBS URL 高级参数

| 参数 | 默认值 | 示例 | 作用 |
| --- | --- | --- | --- |
| `character` | `index.json` 默认角色 | `?character=Claude-Ojou-sama` | 指定启动加载的虚拟形象 ID |
| `zoom` | `1` | `?zoom=1.35` | 放大画面用于半身/头像特写 |
| `offsetY` | `0` | `?offsetY=120` | 放大后的垂直构图偏移（像素） |
| `bg` | `transparent` | `?bg=green` / `?bg=blue` | 切换为纯绿幕 `#00FF00` 或纯蓝幕 `#0000FF` |
| `shadow` | `0` | `?shadow=1` | 开启脚底柔和地面投影 |

> **半身特写透明源示例**：`http://127.0.0.1:5174/?character=DeepSeek-Maid&zoom=1.45&offsetY=180`

---

## 🎭 单目录即插即用角色包规范

所有角色统一放在 `public/characters/<ID>/` 下，一个目录就是一个完整角色包：

```text
public/characters/
├── index.json                  # 角色包全局索引（开发服与 OBS 也会自动扫描新增目录）
├── character.schema.json       # JSON Schema（编辑器自动补全与校验）
└── <角色ID>/                   # 仅允许英文字母、-、_（正则 ^[A-Za-z_-]+$）
    ├── character.json          # 角色配置（rig 锚点、图层、发丝网格、热区、表情、四语）
    ├── avatar.png              # 256×256 方形头像缩略图
    └── layers/
        ├── manifest.json       # 图层清单（可由校验脚本自动生成）
        └── *.png               # 同画幅像素对齐的透明 RGBA 图层
```

- **按需拆解，极简兼容**：纯人类角色无需强行拆出尾巴、兽耳、鹿角或斜挎包；即使只有 4–7 个基础图层或 2–3 个表情也能完美运行，空模块自动隐藏。
- **任意头身比适配**：通过 `character.json` 的 `rig` 配置头球、眼眶、眉色、嘴部、腮红与肩肘枢轴，无缝兼容 Q 版与高挑立绘。

---

## 🤖 内置 AI 自动拆图 Skill（`nb3-live2d-character-creator`）

项目内置面向 Antigravity 及所有兼容 `.agents/skills/` 规范 Agent 工具的 **Windows / macOS / Linux 全平台** 拆图打包 Skill：[`.agents/skills/nb3-live2d-character-creator/SKILL.md`](./.agents/skills/nb3-live2d-character-creator/SKILL.md)。

> **⚠️ Nano Banana 3 专属要求**
> **只有使用 Nano Banana 3（`gemini-nano-banana-3`）才能获取最佳的像素锁定对齐、零溢色抠图、画风一致性与 12 表情拆解效果，其他模型无法保证质量。** Skill 内置强制模型监测逻辑：若检测到当前生图模型并非 Nano Banana 3，会立即向用户发出醒目 `⚠️ 警告` 提示。

### 6 阶段全自动流水线
1. **角色 ID 校验与结构分析**：强制校验 `^[A-Za-z_-]+$` 规范 ID，按角色配色智能选定绿幕（`#00FF00`）或品红/蓝幕，并仅拆解角色实际拥有的部位。
2. **Nano Banana 3 拆层与 12 表情集生成**：生成像素锁定的结构层原图（身体底面含补全脖子/肩膀、后发补全遮挡暗部、前发、双臂、挂件、开眼头部 + 眼白底面）以及 6×2 十二表情参考图。
3. **物理线性去幕抠图（`vlahos_matting.mjs`）**：零依赖跨平台 Node.js Vlahos 物理抠像与边缘溢色消除，完整保留 1–3 px 细发丝。
4. **10 层面部自动拆解（`extract_face_parts.mjs`）**：基于开眼图与眼白图的像素差分，自动切出 `head_sclera`、`iris_left/right`、`eye_mask_left/right`、`eyelash_left/right`、`eyelid_left/right`、`mouth_closed`，并测算精确 `rig` 坐标。
5. **四语 `character.json` 生成**：自动产出完整 `zh / en / ja / ko` 四语人设台词、图层名、表情名与互动动作配置。
6. **一键校验与索引注册（`validate_pack.mjs`）**：校验 Schema、尺寸、Alpha 透明通道，自动生成 `manifest.json` 并登记至 `public/characters/index.json`：
   ```bash
   node .agents/skills/nb3-live2d-character-creator/scripts/validate_pack.mjs <ID> --generate-manifest --register
   ```

### 一句话调用示例
在 Antigravity 或支持 Agent Skills 的工具中打开本项目，上传一张人物立绘并发送：

> 请使用 `/nb3-live2d-character-creator` 把这个角色拆解打包成完整的 Live2D 角色包，角色 ID：`Sakura-Maid`，角色名：`樱花女仆`

---

## 📜 开源协议与版权说明

本项目采用 **「代码 AGPL-3.0 开源 + 原创虚拟形象素材保留全部版权」** 双轨声明：

| 范围 | 授权协议 | 允许事项 | 约束与禁止事项 |
| --- | --- | --- | --- |
| **项目源码、WebGL2 引擎、脚本与 Skill** | **[GNU AGPL-3.0](./LICENSE)** | 自由学习、修改、分发与社区贡献 | 若修改代码并对外提供网络/网页服务，**必须按 AGPL-3.0 公开完整修改源码**并保留版权声明 |
| **`Pandeer-chan-Q` 原始虚拟形象美术与图层资产** | **All Rights Reserved** © [vonzoxo](https://x.com/vonzoxo)（详见 [ASSETS_LICENSE.md](./ASSETS_LICENSE.md)） | 仅限随本仓库在本地非商业运行体验 | **严禁商用**、严禁单独提取图层素材、套皮直播、视频盈利、AI 训练或二次分发 |
| **开源演示角色（`DeepSeek-Maid`、`Claude-Ojou-sama`）** | **粉丝向非官方开源演示角色**（详见 [ASSETS_LICENSE.md](./ASSETS_LICENSE.md)） | 开源学习、引擎测试与多头身比效果展示 | 仅作技术演示，**与 DeepSeek、Anthropic 无任何官方关联或背书**；相关商标归各自权利人所有，禁止商用或冒充官方形象 |

---

<div align="center">

Made with ❤️ by **[vonzoxo](https://x.com/vonzoxo)**

</div>
