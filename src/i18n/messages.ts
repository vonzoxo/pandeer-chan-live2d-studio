import type { Locale, LocaleOption, UiMessages } from "./types";

export const DEFAULT_LOCALE: Locale = "zh";
export const LOCALE_STORAGE_KEY = "pandeer-studio-locale";

export const SUPPORTED_LOCALES: LocaleOption[] = [
  { id: "zh", shortLabel: "中文", nativeLabel: "简体中文" },
  { id: "en", shortLabel: "EN", nativeLabel: "English" },
  { id: "ja", shortLabel: "日本語", nativeLabel: "日本語" },
  { id: "ko", shortLabel: "한국어", nativeLabel: "한국어" }
];

export const UI_MESSAGES: Record<Locale, UiMessages> = {
  zh: {
    langName: "简体中文",
    topBar: {
      switchCharPrefix: "切换形象：",
      switchCharTitle: "切换虚拟形象",
      obsButton: "📺 OBS 源",
      obsTitle: "配置与一键启停 OBS 无背景透明直播源",
      cameraLoading: "面捕加载中...",
      cameraOn: "摄像头面捕：开",
      cameraOff: "摄像头面捕：关",
      cameraTitle: "开启/关闭本地摄像头面部捕捉",
      soundOn: "音效：开",
      soundOff: "音效：关",
      soundTitle: "开关互动音效",
      mouseOn: "鼠标追踪：开",
      mouseOff: "鼠标追踪：关",
      mouseTitle: "开关鼠标视线与头部跟随",
      panels: "控制台",
      panelsTitle: "展开/收起左右控制面板",
      langTitle: "切换界面语言"
    },
    charSwitcher: {
      header: "🎭 选择虚拟形象",
      countBadge: (n) => `${n} 个已配置`,
      tagDefault: "默认",
      tagActive: "当前",
      howToAdd: "➕ 如何添加新虚拟形象？",
      collapseGuide: "收起",
      expandGuide: "查看目录规范",
      guideIntro: "单目录角色包架构，免改代码即可扩展新形象：",
      step1Prefix: "在 ",
      step1Mid: " 中放入 ",
      step2Prefix: "可选登记至 ",
      step2Suffix: "（本地开发/OBS 也会自动扫描）",
      step3Prefix: "或直接让 Agent 调用 Skill ",
      step3Suffix: " 自动拆图打包"
    },
    obsMenu: {
      header: "📺 OBS 无背景透明源",
      checking: "检测中...",
      online: "5174 运行中",
      offline: "已关闭",
      localOnlyBadge: "仅限本地",
      onlineUnavailableNote:
        "线上部署环境暂不支持 OBS 透明源服务，该功能仅限本地运行（npm run dev）时启用。请将项目克隆至本地启动后使用 OBS 直播源。",
      switchStart: "启动 OBS 透明源 (5174)",
      switchStop: "关闭 OBS 透明源 (5174)",
      switchStarting: "正在启动 5174 服务...",
      switchStopping: "正在关闭 5174 服务...",
      presetFull: "全身透明",
      presetBust: "半身特写",
      presetGreen: "绿幕模式",
      shadowToggle: "显示脚底柔和投影（默认关闭，纯透明）",
      copyBtn: "📋 复制 OBS 地址",
      copiedBtn: "✅ 已复制 OBS 地址",
      openPreview: "↗ 新窗口预览",
      tip: "开启开关即可自动运行 5174 服务；OBS 添加「浏览器」来源并粘贴此地址（推荐 864×1152），面捕、表情、动作与风力自动实时同步。"
    },
    cameraCard: {
      title: "📷 摄像头实时面捕",
      statusLoading: "加载模型中...",
      statusTracking: "实时追踪中",
      statusWaiting: "等待入镜",
      statusError: "调用失败",
      statusOff: "未开启",
      btnLoading: "⏳ 初始化中...",
      btnStop: "⏹ 关闭面捕",
      btnStart: "🎥 开启本地面捕",
      wireframeTracking: "线框面捕追踪中",
      wireframeWaiting: "等待人脸入镜",
      wireframeStandby: "极简线框预览 · 待机",
      privacyNote: "基于 MediaPipe Face Landmarker 纯本地推理，画面不会上传服务器。",
      recenter: "🎯 归零校准",
      mirrorOn: "🪞 镜像：开",
      mirrorOff: "🪞 镜像：关",
      toggleWireframe: "线框人脸预览",
      toggleDots: "绿色动捕点位",
      sensitivity: "转头灵敏度",
      errUnsupported: "当前浏览器环境不支持摄像头调用（请使用 localhost 或 HTTPS 打开）。",
      errPermission: "未获得摄像头权限，请在浏览器地址栏允许访问摄像头后重试。",
      errNotFound: "未检测到本机可用摄像头设备。",
      errVideoNotReady: "视频预览节点未就绪"
    },
    expressionsCard: {
      title: (count) => `表情集合（${count}种）`
    },
    actionsCard: {
      title: "互动动作",
      badge: "点击触发"
    },
    windCard: {
      title: "🍃 微风发丝物理",
      badge: "WebGL2 网格",
      strengthLabel: "风力强度（微风 → 阵风）",
      dirLeft: "← 向左吹",
      dirAuto: "🍃 自然微风",
      dirRight: "向右吹 →",
      note: "前刘海、左右鬓发与大波浪后发独立网格飘动，鼠标划过头发还可直接拨动发丝。"
    },
    themeCard: {
      title: "场景背景",
      badge: (count) => `${count} 种主题`,
      themes: {
        "theme-studio": { label: "暖日棚", title: "暖日摄影棚" },
        "theme-sakura": { label: "樱花粉", title: "樱花粉雾" },
        "theme-night": { label: "星空夜", title: "星空暗夜" },
        "theme-grid": { label: "网格检视", title: "透明网格" }
      }
    },
    telemetryCard: {
      title: "实时物理参数",
      sources: {
        camera: "摄像头面捕",
        mouse: "鼠标追踪",
        idle: "待机微动"
      },
      angleX: "Head Angle X",
      angleY: "Head Angle Y",
      eyeL: "左眼 Left Eye",
      eyeR: "右眼 Right Eye",
      mouth: "Mouth 口型",
      breath: "Breath 呼吸"
    },
    layersCard: {
      title: "Nano Banana 图层拆解",
      badge: (count) => `${count} 独立层`,
      explodeLabel: "图层爆炸视图（分层展开）"
    },
    stage: {
      interactPrefix: "✨ 可互动：",
      loading: (loaded, total) => `正在加载 Nano Banana 拆分图层 (${loaded}/${total})...`,
      loadError: (err) => `图层加载失败：${err}`,
      hintClick: "👆 点击部位触发反馈",
      hintPat: "🖐️ 头顶按住滑动「摸摸头」",
      hintHair: "🍃 划过头发可拨动发丝",
      hintCam: "📷 支持摄像头面捕"
    },
    footer: {
      prefix: "© 版权声明：虚拟形象版权属于",
      suffix: "，未经授权严禁商用"
    }
  },
  en: {
    langName: "English",
    topBar: {
      switchCharPrefix: "Model: ",
      switchCharTitle: "Switch Live2D character",
      obsButton: "📺 OBS",
      obsTitle: "Toggle & copy OBS transparent browser source",
      cameraLoading: "Loading Cam...",
      cameraOn: "Face Cam: ON",
      cameraOff: "Face Cam: OFF",
      cameraTitle: "Toggle local webcam face tracking",
      soundOn: "SFX: ON",
      soundOff: "SFX: OFF",
      soundTitle: "Toggle interactive sound effects",
      mouseOn: "Mouse: ON",
      mouseOff: "Mouse: OFF",
      mouseTitle: "Toggle mouse gaze & head tracking",
      panels: "Panels",
      panelsTitle: "Show or hide side control panels",
      langTitle: "Switch display language"
    },
    charSwitcher: {
      header: "🎭 Select Character",
      countBadge: (n) => `${n} Ready`,
      tagDefault: "Default",
      tagActive: "Active",
      howToAdd: "➕ How to add a new character?",
      collapseGuide: "Hide",
      expandGuide: "Folder Guide",
      guideIntro: "Single-folder character packs — add models without editing code:",
      step1Prefix: "Place files inside ",
      step1Mid: " with ",
      step2Prefix: "Optionally add ID to ",
      step2Suffix: " (auto-discovered locally)",
      step3Prefix: "Or run Agent Skill ",
      step3Suffix: " to auto-split & pack an illustration"
    },
    obsMenu: {
      header: "📺 OBS Transparent Source",
      checking: "Checking...",
      online: "5174 Online",
      offline: "Stopped",
      localOnlyBadge: "Local Only",
      onlineUnavailableNote:
        "OBS transparent source is unavailable in online deployments and is only supported when running locally (npm run dev). Clone and run locally to enable OBS integration.",
      switchStart: "Start OBS Server (5174)",
      switchStop: "Stop OBS Server (5174)",
      switchStarting: "Starting 5174 server...",
      switchStopping: "Stopping 5174 server...",
      presetFull: "Full Alpha",
      presetBust: "Bust Close-up",
      presetGreen: "Green Screen",
      shadowToggle: "Show soft floor shadow (off by default)",
      copyBtn: "📋 Copy OBS URL",
      copiedBtn: "✅ Copied OBS URL",
      openPreview: "↗ Open Preview",
      tip: "Toggle the switch to start/stop port 5174 directly. Add a Browser Source in OBS with this URL (864×1152 recommended) for live sync."
    },
    cameraCard: {
      title: "📷 Webcam Face Tracking",
      statusLoading: "Loading...",
      statusTracking: "Tracking",
      statusWaiting: "No Face",
      statusError: "Failed",
      statusOff: "Off",
      btnLoading: "⏳ Loading...",
      btnStop: "⏹ Stop Cam",
      btnStart: "🎥 Face Tracking",
      wireframeTracking: "Wireframe Tracking",
      wireframeWaiting: "Awaiting Face",
      wireframeStandby: "Wireframe Preview · Standby",
      privacyNote: "100% local MediaPipe Face Landmarker inference — video never leaves your device.",
      recenter: "🎯 Recenter",
      mirrorOn: "🪞 Mirror: ON",
      mirrorOff: "🪞 Mirror: OFF",
      toggleWireframe: "Wireframe View",
      toggleDots: "Green Mocap Dots",
      sensitivity: "Head Turn Sensitivity",
      errUnsupported: "Webcam API is unavailable in this browser (use localhost or HTTPS).",
      errPermission: "Camera permission denied. Please allow webcam access in your browser bar.",
      errNotFound: "No local webcam device was detected.",
      errVideoNotReady: "Video preview node is not ready"
    },
    expressionsCard: {
      title: (count) => `Expressions (${count})`
    },
    actionsCard: {
      title: "Quick Actions",
      badge: "Click"
    },
    windCard: {
      title: "🍃 Flowing Hair Physics",
      badge: "WebGL2 Mesh",
      strengthLabel: "Wind Strength (Breeze → Gust)",
      dirLeft: "← Left",
      dirAuto: "🍃 Breeze",
      dirRight: "Right →",
      note: "Bangs, cheek locks, and wavy back hair flutter on GPU meshes. Sweep cursor over hair to brush it."
    },
    themeCard: {
      title: "Stage Backdrop",
      badge: (count) => `${count} Themes`,
      themes: {
        "theme-studio": { label: "Studio", title: "Warm Studio" },
        "theme-sakura": { label: "Sakura", title: "Sakura Mist" },
        "theme-night": { label: "Night", title: "Starry Night" },
        "theme-grid": { label: "Grid", title: "Alpha Grid" }
      }
    },
    telemetryCard: {
      title: "Live Physics Telemetry",
      sources: {
        camera: "Webcam",
        mouse: "Mouse",
        idle: "Idle"
      },
      angleX: "Head Angle X",
      angleY: "Head Angle Y",
      eyeL: "Left Eye",
      eyeR: "Right Eye",
      mouth: "Mouth Open",
      breath: "Breath"
    },
    layersCard: {
      title: "Layer Breakdown",
      badge: (count) => `${count} Layers`,
      explodeLabel: "Exploded Layer View"
    },
    stage: {
      interactPrefix: "✨ Interact: ",
      loading: (loaded, total) => `Loading Live2D character layers (${loaded}/${total})...`,
      loadError: (err) => `Layer load failed: ${err}`,
      hintClick: "👆 Click parts to react",
      hintPat: "🖐️ Drag head to pat",
      hintHair: "🍃 Sweep hair to brush",
      hintCam: "📷 Webcam mocap ready"
    },
    footer: {
      prefix: "© Copyright: Virtual character belongs to",
      suffix: " — Commercial use prohibited without permission"
    }
  },
  ja: {
    langName: "日本語",
    topBar: {
      switchCharPrefix: "モデル：",
      switchCharTitle: "バーチャルキャラクターを切り替え",
      obsButton: "📺 OBS ソース",
      obsTitle: "OBS 透過ブラウザソースの起動／停止と URL コピー",
      cameraLoading: "読込中...",
      cameraOn: "顔トラッキング：ON",
      cameraOff: "顔トラッキング：OFF",
      cameraTitle: "ローカル Web カメラ顔トラッキングを切替",
      soundOn: "効果音：ON",
      soundOff: "効果音：OFF",
      soundTitle: "インタラクション効果音を切替",
      mouseOn: "マウス追従：ON",
      mouseOff: "マウス追従：OFF",
      mouseTitle: "マウス視線・頭部追従を切替",
      panels: "パネル",
      panelsTitle: "左右コントロールパネルを開閉",
      langTitle: "表示言語を切り替え"
    },
    charSwitcher: {
      header: "🎭 キャラクター選択",
      countBadge: (n) => `${n} 体登録済`,
      tagDefault: "標準",
      tagActive: "使用中",
      howToAdd: "➕ 新しいキャラクターを追加するには？",
      collapseGuide: "閉じる",
      expandGuide: "フォルダ構成を見る",
      guideIntro: "1フォルダ完結パック形式・コード編集なしで追加できます：",
      step1Prefix: "",
      step1Mid: " に ",
      step2Prefix: "任意で ",
      step2Suffix: " に登録（ローカルでは自動検出）",
      step3Prefix: "または Agent Skill ",
      step3Suffix: " でイラストを自動パーツ分割＆パック化"
    },
    obsMenu: {
      header: "📺 OBS 背景透過ソース",
      checking: "確認中...",
      online: "5174 稼働中",
      offline: "停止中",
      localOnlyBadge: "ローカル限定",
      onlineUnavailableNote:
        "オンライン環境では OBS 透過ソースは利用できません（ローカル実行 `npm run dev` 専用です）。OBS 連携を利用する場合はローカル環境で起動してください。",
      switchStart: "OBS サーバーを起動 (5174)",
      switchStop: "OBS サーバーを停止 (5174)",
      switchStarting: "5174 を起動中...",
      switchStopping: "5174 を停止中...",
      presetFull: "全身透過",
      presetBust: "バストアップ",
      presetGreen: "グリーンバック",
      shadowToggle: "足元の柔らかい影を表示（標準OFF・完全透過）",
      copyBtn: "📋 OBS URL をコピー",
      copiedBtn: "✅ URL をコピーしました",
      openPreview: "↗ 別窓でプレビュー",
      tip: "スイッチを ON にすると 5174 サーバーが自動起動します。OBS の「ブラウザ」ソースにこの URL を貼り付けてください（推奨 864×1152）。"
    },
    cameraCard: {
      title: "📷 カメラ顔トラッキング",
      statusLoading: "モデル読込中...",
      statusTracking: "トラッキング中",
      statusWaiting: "顔を検出中",
      statusError: "起動失敗",
      statusOff: "オフ",
      btnLoading: "⏳ 初期化中...",
      btnStop: "⏹ トラッキング停止",
      btnStart: "🎥 ローカル顔トラッキング開始",
      wireframeTracking: "ワイヤーフレーム追従中",
      wireframeWaiting: "顔の入室待ち",
      wireframeStandby: "ワイヤーフレーム · 待機中",
      privacyNote: "MediaPipe Face Landmarker による完全ローカル推論。映像は外部送信されません。",
      recenter: "🎯 正面リセット",
      mirrorOn: "🪞 左右反転：ON",
      mirrorOff: "🪞 左右反転：OFF",
      toggleWireframe: "ワイヤーフレーム表示",
      toggleDots: "モーキャップ点表示",
      sensitivity: "首振り感度",
      errUnsupported: "このブラウザ環境ではカメラ API を利用できません（localhost または HTTPS で開いてください）。",
      errPermission: "カメラの権限が拒否されました。ブラウザのアドレスバーから許可して再試行してください。",
      errNotFound: "利用可能なカメラデバイスが見つかりませんでした。",
      errVideoNotReady: "映像プレビューの準備が完了していません"
    },
    expressionsCard: {
      title: (count) => `表情セット（${count}種）`
    },
    actionsCard: {
      title: "アクション",
      badge: "クリック再生"
    },
    windCard: {
      title: "🍃 髪揺れ・風物理",
      badge: "WebGL2 メッシュ",
      strengthLabel: "風の強さ（そよ風 → 強風）",
      dirLeft: "← 左向き",
      dirAuto: "🍃 自然な微風",
      dirRight: "右向き →",
      note: "前髪・横髪・後ろ髪が独立した GPU メッシュで揺れます。カーソルで髪をなでることもできます。"
    },
    themeCard: {
      title: "背景テーマ",
      badge: (count) => `${count} 種類`,
      themes: {
        "theme-studio": { label: "スタジオ", title: "暖色スタジオ" },
        "theme-sakura": { label: "桜ピンク", title: "桜ミスト" },
        "theme-night": { label: "星空", title: "星空ナイト" },
        "theme-grid": { label: "透過格子", title: "透過グリッド" }
      }
    },
    telemetryCard: {
      title: "リアルタイム物理パラメータ",
      sources: {
        camera: "カメラ面捕",
        mouse: "マウス追従",
        idle: "待機モーション"
      },
      angleX: "Head Angle X",
      angleY: "Head Angle Y",
      eyeL: "左目 Left Eye",
      eyeR: "右目 Right Eye",
      mouth: "口パク Mouth",
      breath: "呼吸 Breath"
    },
    layersCard: {
      title: "Nano Banana パーツ分解",
      badge: (count) => `${count} 独立レイヤー`,
      explodeLabel: "レイヤー展開ビュー（分解表示）"
    },
    stage: {
      interactPrefix: "✨ タッチ可能：",
      loading: (loaded, total) => `Live2D パーツを読込中 (${loaded}/${total})...`,
      loadError: (err) => `レイヤー読込エラー：${err}`,
      hintClick: "👆 部位クリックで反応",
      hintPat: "🖐️ 頭をなでて「なでなで」",
      hintHair: "🍃 髪をなぞって揺らす",
      hintCam: "📷 カメラ顔トラッキング対応"
    },
    footer: {
      prefix: "© 著作権表示：キャラクター著作権は",
      suffix: " に帰属します（無断商用利用禁止）"
    }
  },
  ko: {
    langName: "한국어",
    topBar: {
      switchCharPrefix: "캐릭터: ",
      switchCharTitle: "가상 캐릭터 전환",
      obsButton: "📺 OBS 소스",
      obsTitle: "OBS 투명 배경 브라우저 소스 켜기/끄기 및 주소 복사",
      cameraLoading: "로딩 중...",
      cameraOn: "얼굴 추적: 켜짐",
      cameraOff: "얼굴 추적: 꺼짐",
      cameraTitle: "로컬 웹캠 얼굴 추적 켜기/끄기",
      soundOn: "효과음: 켜짐",
      soundOff: "효과음: 꺼짐",
      soundTitle: "상호작용 효과음 켜기/끄기",
      mouseOn: "마우스 추적: 켜짐",
      mouseOff: "마우스 추적: 꺼짐",
      mouseTitle: "마우스 시선 및 고개 추적 켜기/끄기",
      panels: "패널",
      panelsTitle: "좌우 컨트롤 패널 접기/펼치기",
      langTitle: "표시 언어 전환"
    },
    charSwitcher: {
      header: "🎭 캐릭터 선택",
      countBadge: (n) => `${n}개 등록됨`,
      tagDefault: "기본",
      tagActive: "현재",
      howToAdd: "➕ 새 캐릭터는 어떻게 추가하나요?",
      collapseGuide: "접기",
      expandGuide: "폴더 구조 보기",
      guideIntro: "단일 폴더 캐릭터 팩 구조로 코드 수정 없이 추가할 수 있습니다:",
      step1Prefix: "",
      step1Mid: " 폴더에 ",
      step2Prefix: "선택적으로 ",
      step2Suffix: " 에 등록 (로컬 실행 시 자동 스캔)",
      step3Prefix: "또는 Agent Skill ",
      step3Suffix: " 로 일러스트 자동 분해 및 패키징"
    },
    obsMenu: {
      header: "📺 OBS 투명 배경 소스",
      checking: "확인 중...",
      online: "5174 실행 중",
      offline: "꺼짐",
      localOnlyBadge: "로컬 전용",
      onlineUnavailableNote:
        "온라인 배포 환경에서는 OBS 투명 소스를 사용할 수 없으며 로컬 실행(npm run dev)에서만 지원됩니다. OBS 연동은 프로젝트를 로컬에서 실행해 이용해 주세요.",
      switchStart: "OBS 서버 켜기 (5174)",
      switchStop: "OBS 서버 끄기 (5174)",
      switchStarting: "5174 서버 시작 중...",
      switchStopping: "5174 서버 중지 중...",
      presetFull: "전신 투명",
      presetBust: "상반신 클로즈업",
      presetGreen: "크로마키 그린",
      shadowToggle: "발밑 부드러운 그림자 표시 (기본 꺼짐 · 완전 투명)",
      copyBtn: "📋 OBS 주소 복사",
      copiedBtn: "✅ OBS 주소 복사됨",
      openPreview: "↗ 새 창에서 미리보기",
      tip: "스위치를 켜면 5174 서버가 자동으로 시작됩니다. OBS '브라우저' 소스에 이 URL을 붙여넣으세요(권장 864×1152)."
    },
    cameraCard: {
      title: "📷 웹캠 실시간 얼굴 추적",
      statusLoading: "모델 로딩 중...",
      statusTracking: "실시간 추적 중",
      statusWaiting: "얼굴 대기 중",
      statusError: "연결 실패",
      statusOff: "꺼짐",
      btnLoading: "⏳ 초기화 중...",
      btnStop: "⏹ 얼굴 추적 중지",
      btnStart: "🎥 로컬 얼굴 추적 시작",
      wireframeTracking: "와이어프레임 추적 중",
      wireframeWaiting: "얼굴 인식 대기 중",
      wireframeStandby: "와이어프레임 · 대기 중",
      privacyNote: "MediaPipe Face Landmarker 100% 로컬 추론으로 영상이 외부 서버로 전송되지 않습니다.",
      recenter: "🎯 정면 초기화",
      mirrorOn: "🪞 좌우 반전: 켜짐",
      mirrorOff: "🪞 좌우 반전: 꺼짐",
      toggleWireframe: "와이어프레임 미리보기",
      toggleDots: "모캡 포인트 표시",
      sensitivity: "고개 회전 민감도",
      errUnsupported: "현재 브라우저 환경에서는 카메라를 지원하지 않습니다(localhost 또는 HTTPS로 열어주세요).",
      errPermission: "카메라 권한이 거부되었습니다. 브라우저 주소창에서 권한을 허용한 뒤 다시 시도하세요.",
      errNotFound: "사용 가능한 로컬 카메라 장치를 찾지 못했습니다.",
      errVideoNotReady: "비디오 미리보기 노드가 준비되지 않았습니다"
    },
    expressionsCard: {
      title: (count) => `표정 모음 (${count}종)`
    },
    actionsCard: {
      title: "상호작용 동작",
      badge: "클릭 실행"
    },
    windCard: {
      title: "🍃 바람 · 머리카락 물리",
      badge: "WebGL2 메시",
      strengthLabel: "바람 세기 (산들바람 → 강풍)",
      dirLeft: "← 왼쪽 바람",
      dirAuto: "🍃 자연 산들바람",
      dirRight: "오른쪽 바람 →",
      note: "앞머리, 옆머리, 뒷머리가 독립된 GPU 메시로 흔들리며 마우스로 머리카락을 쓰다듬을 수도 있습니다."
    },
    themeCard: {
      title: "무대 배경",
      badge: (count) => `${count}가지 테마`,
      themes: {
        "theme-studio": { label: "스튜디오", title: "따뜻한 스튜디오" },
        "theme-sakura": { label: "벚꽃 핑크", title: "벚꽃 미스트" },
        "theme-night": { label: "별빛 밤", title: "별빛 나이트" },
        "theme-grid": { label: "투명 격자", title: "투명 그리드" }
      }
    },
    telemetryCard: {
      title: "실시간 물리 파라미터",
      sources: {
        camera: "웹캠 추적",
        mouse: "마우스 추적",
        idle: "대기 모션"
      },
      angleX: "Head Angle X",
      angleY: "Head Angle Y",
      eyeL: "왼쪽 눈 Left Eye",
      eyeR: "오른쪽 눈 Right Eye",
      mouth: "입 모양 Mouth",
      breath: "호흡 Breath"
    },
    layersCard: {
      title: "Nano Banana 레이어 분해",
      badge: (count) => `${count}개 독립 레이어`,
      explodeLabel: "레이어 분해 뷰 (펼쳐 보기)"
    },
    stage: {
      interactPrefix: "✨ 상호작용: ",
      loading: (loaded, total) => `Live2D 레이어 로딩 중 (${loaded}/${total})...`,
      loadError: (err) => `레이어 로드 실패: ${err}`,
      hintClick: "👆 부위 클릭 시 반응",
      hintPat: "🖐️ 머리 누르고 문질러 쓰다듬기",
      hintHair: "🍃 머리카락 스쳐서 흩날리기",
      hintCam: "📷 웹캠 얼굴 추적 지원"
    },
    footer: {
      prefix: "© 저작권 안내: 가상 캐릭터 저작권은",
      suffix: " 에게 있으며 무단 상업적 이용을 금지합니다"
    }
  }
};

function isSupportedLocale(v: string | null): v is Locale {
  return v === "zh" || v === "en" || v === "ja" || v === "ko";
}

export function loadInitialLocale(): Locale {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("lang");
    if (isSupportedLocale(fromUrl)) return fromUrl;
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isSupportedLocale(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_LOCALE;
}
