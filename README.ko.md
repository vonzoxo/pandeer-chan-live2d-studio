<div align="center">

# Pandeer-chan Live2D Studio

**React 19 + TypeScript + 네이티브 WebGL2 메시 변형 + MediaPipe 100% 로컬 웹캠 얼굴 트래킹으로 구축된 Cubism SDK 없는 초경량 Live2D 버추얼 캐릭터 스튜디오 & OBS 투명 배경 방송 오버레이. 단일 폴더 플러그 앤 플레이 캐릭터 팩과 Nano Banana 3 전용 AI 자동 레이어 분리 Agent Skill을 기본 내장했습니다.**

[![라이브 데모](https://img.shields.io/badge/Live%20Demo-온라인%20체험-FF6B35?logo=cloudflare&logoColor=white)](https://pandeer-chan-live2d-studio.123vx.workers.dev)
[![X: @vonzoxo](https://img.shields.io/badge/X%20팔로우-@vonzoxo-000000?logo=x&logoColor=white)](https://x.com/vonzoxo)
[![License: AGPL v3](https://img.shields.io/badge/코드%20라이선스-AGPL--3.0-blue.svg)](./LICENSE)
[![Assets: All Rights Reserved](https://img.shields.io/badge/오리지널%20아트-All%20Rights%20Reserved-red.svg)](./ASSETS_LICENSE.md)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebGL2](https://img.shields.io/badge/렌더러-WebGL2%20%2B%20Canvas2D-FF6B35)](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext)
[![MediaPipe](https://img.shields.io/badge/얼굴%20트래킹-MediaPipe%20로컬%20WASM-00A86B)](https://developers.google.com/mediapipe)

[English](./README.md) | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md) | **한국어**

</div>

---

## 🖼️ 스크린샷 갤러리

![Pandeer-chan Live2D Studio Preview](./docs/preview.png)

| 17 레이어 2.5D 분해도 & 별빛 눈동자 (`Pandeer-chan-Q`)<br/><sub>오리지널 캐릭터 © [@vonzoxo](https://x.com/vonzoxo) · 무단 상업적 이용 금지</sub> | 별빛 밤 다크 테마 · 일본어 UI (`DeepSeek-Maid`) |
| :---: | :---: |
| ![17 레이어 분해도](./docs/preview-explode.png) | ![DeepSeek 메이드 다크 테마](./docs/preview-deepseek.png) |

| 벚꽃 핑크 테마 · 영어 UI · 원클릭 OBS 스위치 (`Claude-Ojou-sama`) |
| :---: |
| ![Claude 아가씨 영어 UI 및 OBS 스위치](./docs/preview-claude-obs.png) |

> **⚠️ 듀얼 라이선스 및 오리지널 캐릭터 저작권 안내**
> - **소스 코드·WebGL2 엔진·스크립트·Agent Skill**: **[GNU AGPL-3.0](./LICENSE)** 오픈소스로 제공됩니다. 코드를 수정하여 네트워크/웹 서비스로 제공할 경우 수정된 전체 소스 코드를 AGPL-3.0으로 공개해야 합니다.
> - **오리지널 캐릭터 `Pandeer-chan-Q` 아트워크 및 레이어 에셋**: 모든 권리는 **[vonzoxo](https://x.com/vonzoxo)** 에게 있습니다(**All Rights Reserved**, [ASSETS_LICENSE.md](./ASSETS_LICENSE.md) 참조). **AGPL-3.0이 적용되지 않으며**, 상업적 이용, 레이어 단독 추출, 버튜버 방송/리깅 도용, AI 학습 및 재배포를 엄격히 금지합니다. 방송이나 공개 서비스에는 본인의 오리지널 또는 적법한 라이선스를 보유한 캐릭터 팩으로 교체해 주세요.

---

## ✨ 핵심 기능

| 기능 | 상세 설명 |
| --- | --- |
| 🎨 **Cubism SDK 없는 네이티브 WebGL2 엔진** | 무거운 Live2D Cubism SDK나 Three.js 없이 순수 HTML5 Canvas2D + WebGL2 GPU 삼각 메시로 60–120 FPS의 부드러운 렌더링을 구현합니다. |
| 🌀 **2.5D 구면 회전 & 머리카락 물리** | `head_face` 20×20 구면 투영 메시와 앞머리·귀·뿔·뒷머리 Z-깊이 시차, 다중 주파수 자연풍, 스프링 관성 체인, 마우스 쓸어넘기기 물리를 지원합니다. |
| 😆 **12가지 다이내믹 표정 + 부위 인터랙션** | 10계층 모듈형 얼굴 합성(흰자/동공 마스크/동적 눈꺼풀/파라메트릭 입/컬러 눈썹)으로 12개 표정, 부위 클릭 반응, 연속 쓰담쓰담, Web Audio 효과음을 제공합니다. |
| 📷 **100% 로컬 MediaPipe 웹캠 얼굴 트래킹** | 브라우저 내 WebAssembly에서 완전 로컬 추론하여 영상이 외부 서버로 절대 전송되지 않습니다. 3축 고개 회전, 좌우 독립 깜빡임/윙크, 립싱크, 눈썹 올림을 추적합니다. |
| 📺 **OBS Studio 투명 방송 소스 (`5174`)** | UI 없는 순수 투명 배경 전용 페이지로, SSE + `BroadcastChannel`을 통해 Studio(`5173`)와 실시간 지연 없이 동기화되며 확대 구도 및 크로마키 모드를 지원합니다. |
| 🎭 **단일 폴더 플러그 앤 플레이 캐릭터 팩** | `public/characters/<ID>/` 폴더만 추가하면 Studio와 OBS에서 즉시 인식됩니다(**TypeScript 수정 및 재빌드 불필요**). 최소 4개 레이어부터 풀 25장 PNG까지 호환됩니다. |
| 🤖 **Nano Banana 3 AI 자동 분리 Agent Skill 내장** | Windows / macOS / Linux 전 플랫폼 호환 `.agents/skills/nb3-live2d-character-creator/`로 일러스트 한 장에서 4개 언어·12표정 Live2D 팩을 자동 생성합니다. |
| 🌐 **한·영·중·일 4개 언어 네이티브 지원** | 콘솔 UI는 물론 각 캐릭터의 대사, 표정 이름, 레이어 라벨까지 4개 언어로 즉시 전환할 수 있습니다. |

---

## 🏗️ 기술 아키텍처

```mermaid
flowchart LR
  subgraph Input["실시간 입력"]
    Mouse["마우스 시선 추적 / 클릭 영역<br/>연속 쓰담쓰담 & 머리 쓸어넘기기"]
    Cam["로컬 웹캠<br/>MediaPipe FaceLandmarker WASM"]
    UI["Studio 컨트롤 패널<br/>12 표정 / 액션 / 바람 / 분해도"]
  end

  subgraph Data["단일 폴더 캐릭터 팩 (public/characters/<ID>/)"]
    JSON["character.json<br/>rig 앵커 · layers · hairMeshes · 12 표정 · 4개 언어"]
    PNGs["픽셀 정렬 투명 RGBA 레이어<br/>(4~25개 독립 PNG)"]
  end

  subgraph Engine["코어 렌더 & 물리 엔진 (src/engine/)"]
    Rig["Live2DEngine.ts<br/>스프링 감쇠 키네마틱스 · 2.5D 시차<br/>비율 적응 faceScale · 10계층 얼굴 합성"]
    GPU["WebGLHairMesh.ts<br/>GPU 삼각 메시 변형 · 구면 헤드 셰이더<br/>다중 주파수 돌풍 & 머리카락 관성"]
    SFX["SoundFX.ts<br/>무에셋 Web Audio 효과음 신시사이저"]
  end

  subgraph Output["듀얼 출력"]
    Studio["Studio 캔버스 (포트 5173)<br/>4종 배경 테마 + 레이어 분해도 뷰어"]
    OBS["OBS 투명 오버레이 (포트 5174)<br/>SSE + BroadcastChannel 실시간 동기화"]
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
  Cam -->|"실시간 FaceRigInput"| OBS
```

### 코어 엔진 설계 핵심

1. **WebGL2 + Canvas2D 하이브리드 렌더러 (`src/engine/Live2DEngine.ts` & `WebGLHairMesh.ts`)**
   - **2.5D 구면 헤드 투영**: `head_face`, `hair_bangs`, `hair_side_left`, `hair_side_right`를 3D 곡면 구형 메시(`sphereHead: true`, 레이어별 `sphereZBias`)에 매핑하여 고개를 돌릴 때 앞머리가 얼굴 앞으로 자연스럽게 미끄러지고 귀·뿔·장식·뒷머리에 입체적인 시차가 발생합니다.
   - **GPU 머리카락 & 꼬리 메시 물리**: 변형 대상 레이어를 촘촘한 삼각 그리드(예: 뒷머리 `18×22`)로 분할하여 모근 고정(`rootPin`), 외곽 흔들림 증폭(`outerBoost`), 다중 주파수 돌풍 및 커서 상호작용 변형을 실시간 계산합니다.
   - **비율 자동 스케일링 (`faceScale`)**: `headSphere.rx / 182` 비율에 맞춰 눈꺼풀 피벗(`cy - 10 * faceScale`), 깜빡임 폭, 프로시저럴 눈썹, 볼터치, 눈물, 별빛 눈동자, 파라메트릭 입 모양을 자동 조절하므로 **2.5등신 SD 캐릭터**(`Pandeer-chan-Q`)와 **7등신 장신 애니메이션 일러스트**(`DeepSeek-Maid`, `Claude-Ojou-sama`)를 하나의 엔진으로 완벽 지원합니다.
   - **10계층 동적 얼굴 합성**: `head_sclera` → `eye_mask_left/right`로 클리핑된 `iris_left/right` → `eyelid_left/right` → `eyelash_left/right` → 프로시저럴 그라데이션 눈썹 → `mouth_closed` / 파라메트릭 입 → 표정 VFX 순으로 합성합니다.

2. **프로젝트 디렉터리 구조**
   ```text
   pandeer-chan-live2d-studio/
   ├── public/characters/                 # 플러그 앤 플레이 단일 폴더 캐릭터 팩
   │   ├── index.json                     # 캐릭터 목록 (dev / OBS 자동 스캔 지원)
   │   ├── character.schema.json          # JSON Schema (검증 및 자동 완성)
   │   ├── Pandeer-chan-Q/                # SD 판디어쨩 (17 레이어 / 25 PNG)
   │   ├── DeepSeek-Maid/                 # DeepSeek 메이드 (15 레이어 / 23 PNG)
   │   └── Claude-Ojou-sama/              # Claude 아가씨 (10 레이어 / 18 PNG)
   ├── src/
   │   ├── engine/                        # Live2DEngine / WebGLHairMesh / FaceTracker / SoundFX
   │   ├── characters/                    # 타입 정의 · 동적 로더 · 4개 언어 병합
   │   ├── components/                    # 무대 캔버스 · 제어 패널 · OBS 오버레이 · 스위처
   │   ├── hooks/useFaceTracking.ts       # 웹캠 생명주기 · 자세 보정 · 실시간 텔레메트리
   │   └── i18n/                          # zh / en / ja / ko 인터페이스 번역 번들
   ├── scripts/obs-server.mjs             # OBS 전용 독립 HTTP + SSE 서버 (포트 5174)
   ├── public/_headers                    # Cloudflare Workers 캐시 및 WASM MIME 헤더
   ├── wrangler.jsonc                     # Cloudflare Workers Git 저장소 배포 설정
   └── .agents/skills/nb3-live2d-character-creator/
       ├── SKILL.md                       # 6단계 Nano Banana 3 Live2D 분리 워크플로우
       ├── references/                    # 레이어 규격 · 12표정 규격 · 프롬프트 & JSON 템플릿
       └── scripts/                       # 무의존 크로스플랫폼 크로마키 매팅 · 얼굴 분리 · 검증기
   ```

---

## 🚀 설치 및 빠른 시작

### 사전 요구 사항
- **Node.js >= 18** (`npm` 포함)
- WebGL2를 지원하는 최신 브라우저 (얼굴 트래킹 사용 시 웹캠 필요)

### 1. 저장소 클론 및 패키지 설치
```bash
git clone https://github.com/vonzoxo/pandeer-chan-live2d-studio.git
cd pandeer-chan-live2d-studio
npm install
```

### 2. Studio 컨트롤 워크벤치 실행 (기본 `http://127.0.0.1:5173/`)
```bash
npm run dev
```
- 주요 URL 파라미터:
  - `?character=Claude-Ojou-sama` (`Pandeer-chan-Q`, `DeepSeek-Maid`, 또는 사용자 정의 ID)
  - `?lang=ko` (`zh` | `en` | `ja` | `ko`)

### 3. 화면 내 스위치로 OBS 투명 소스 원클릭 켜기 (`http://127.0.0.1:5174/`)
- **별도 터미널 불필요!** Studio(`5173`) 좌측 패널의 **`📺 OBS 소스`**를 열고 **「OBS 서버 켜기 (5174)」** 스위치를 켜기만 하면 됩니다.
- 최초 실행 시 `dist/`가 없으면 자동으로 빌드하며, 스위치를 끄거나 Studio를 종료할 때 `5174` 서버도 깔끔하게 정리됩니다.
- *(선택 사항: Studio 없이 단독으로 5174만 실행할 때는 `npm run build && npm run obs` 명령어도 그대로 지원합니다.)*

> **핫 로딩 지원**: Studio(`5173`)와 OBS(`5174`) 모두 디스크의 `public/characters/`를 실시간으로 읽으므로 새 캐릭터 팩을 추가할 때 **재빌드가 필요 없습니다**.

### 4. Cloudflare Workers 배포 (Git 저장소 연동)
[`wrangler.jsonc`](./wrangler.jsonc), [`public/_headers`](./public/_headers) 및 자체 호스팅 MediaPipe 오프라인 모델(`public/mediapipe/`)이 이미 준비되어 있습니다:
1. 저장소를 GitHub / GitLab에 푸시합니다.
2. Cloudflare 대시보드에서 **Workers & Pages → 애플리케이션 만들기 → Git 저장소에서 가져오기**를 선택합니다.
3. 빌드 설정:
   - **빌드 명령어**: `npm run build`
   - **배포 명령어**: `npx wrangler deploy`
4. HTTPS 환경에서 Studio, 3종 캐릭터, 4개 언어, 로컬 웹캠 얼굴 추적이 즉시 동작합니다*(온라인 배포 시 `📺 OBS 소스`는 자동으로「로컬 전용」안내를 표시합니다)*.

---

## 🎭 기본 포함 쇼케이스 캐릭터

| 캐릭터 ID | 표시 이름 | 비율 및 스타일 | 레이어 / PNG | 권리 구분 |
| --- | --- | --- | :-: | --- |
| `Pandeer-chan-Q` | SD 판디어쨩 | 2.5등신 SD 레서판다 사슴 소녀 | 17개 / 25 PNG | 오리지널 © [vonzoxo](https://x.com/vonzoxo) (All Rights Reserved) |
| `DeepSeek-Maid` | DeepSeek 메이드 | 6.5등신 고래귀 롱헤어 메이드 | 15개 / 23 PNG | 비공식 팬메이드 오픈소스 데모 |
| `Claude-Ojou-sama` | Claude 아가씨 | 7등신 순수 인간 귀족 아가씨 | 10개 / 18 PNG | 비공식 팬메이드 오픈소스 데모 |

---

## 😆 12가지 풍부한 표정 & 인터랙션

풀 캐릭터 팩은 **12가지 표정**(웹캠 트래킹 시 한쪽 눈 **윙크** 추가 지원)과 스프링 보간 전환, 4개 언어 캐릭터 전용 대사를 제공합니다.

| 번호 | 표정 ID | 표정명 | 시각 효과 및 애니메이션 |
| :-: | --- | --- | --- |
| 1 | `default` | 😊 미소 (기본) | 부드러운 기본 미소, 자연스러운 자동 깜빡임, 호흡, 시선 추적 |
| 2 | `happy` | 😆 환한 웃음 | 초승달 웃는 눈 (`^ ^`), 활짝 웃는 입, 따뜻한 볼터치 |
| 3 | `surprised` | 😮 놀람 | 살짝 커지거나 수축된 동공, 치켜뜬 눈썹, O자 입, 놀람 아이콘 |
| 4 | `confused` | ❓ 의아함 | 비대칭 의문 눈썹, 살짝 기울인 고개, 작은 입, `?` 말풍선 |
| 5 | `thinking` | 💭 생각 중 | 비스듬히 위를 보는 사색 시선, 고민 눈썹, `...` 생각 말풍선 |
| 6 | `smug` | 😏 뿌듯함 | 자신감 넘치는 반눈, 올라간 입꼬리, 반짝임 + 콧김 이펙트 |
| 7 | `shy` | 😳 부끄러움 | 짙은 홍조 + 사선 수줍음 선, 수줍게 내리깐 눈 |
| 8 | `aggrieved` | 🥺 서운함 | 처진 팔자 눈썹, 삐죽거리는 입, 반짝이는 눈물 애니메이션 |
| 9 | `sleepy` | 😴 졸림 | 무겁게 감기는 눈꺼풀, 부드러운 하품, 떠다니는 `Zzz` 아이콘 |
| 10 | `serious` | 😤 진지함 | 곧게 모인 진지한 눈썹, 정면 시선 고정, 단정한 다문 입 |
| 11 | `angry` | 💢 화남 | 날카롭게 세운 화난 눈썹, 외치는 입, 뛰는 핏줄 기호 (`💢`) |
| 12 | `delighted` | 🤩 감격 | 황금빛 **별 모양 눈동자 하이라이트**, 환한 미소, 발랄한 점프 |

### 무대 인터랙션 기능
- **부위별 클릭 반응**: 머리, 볼, 귀, 뿔, 머리핀/방울, 퍼프 소매, 꼬리, 드레스를 클릭하면 부위별 탄성 흔들림·효과음·캐릭터 대사가 반응합니다.
- **연속 쓰담쓰담**: 머리 위를 누른 채 좌우로 문지르면 눈을 지그시 감고 하트 파티클이 떠오릅니다.
- **머리카락 쓸어넘기기**: 마우스로 머리카락이나 꼬리를 스치면 WebGL2 메시가 물리적으로 흔들립니다.
- **레이어 분해도 (`0%–100%`)**: 슬라이더로 모든 독립 레이어를 공간에 펼쳐 투명 경계와 리깅 구조를 한눈에 점검할 수 있습니다.

---

## 📷 100% 로컬 MediaPipe 웹캠 얼굴 트래킹

1. Studio(`5173`) 좌측 상단의 **「로컬 트래킹 켜기」** 버튼을 클릭합니다.
2. 브라우저 카메라 권한을 허용하면 `@mediapipe/tasks-vision`의 `FaceLandmarker`가 **100% 로컬 브라우저 WebAssembly에서 실행**됩니다(영상 외부 전송 없음).
3. 정면을 바라본 상태에서 **「자세 보정」**을 눌러 기본 중립 자세를 맞춥니다.
4. 3축 머리 회전(Yaw / Pitch / Roll), 좌우 독립 눈 깜빡임 및 윙크, 연속 립싱크, 눈썹 움직임, 시선 방향을 실시간 반영하며 미니멀 와이어프레임 모니터와 물리 파라미터 게이지로 확인할 수 있습니다.

---

## 📺 OBS Studio 투명 오버레이 연동 (`5174`)

> **⚠️ 로컬 환경 전용**: Cloudflare Pages / Workers 등 **온라인 배포 환경에서는 OBS 소스를 사용할 수 없으며**, 로컬 실행(`npm run dev`) 시에만 활성화할 수 있습니다.

`scripts/obs-server.mjs`는 포트 **`5174`**에서 UI가 전혀 없는 순수 투명 배경 캐릭터 화면을 제공하며, Studio(`5173`)와 **SSE(`/api/obs/stream`) + `BroadcastChannel`**로 실시간 동기화됩니다.

### 설정 방법
1. Studio(`npm run dev`)를 실행한 뒤 좌측 **`📺 OBS 소스`** 팝업에서 **「OBS 서버 켜기 (5174)」** 스위치를 켭니다(별도 터미널 불필요).
2. 프리셋(`전신 투명` / `상반신 클로즈업` / `크로마키 그린`)을 선택하고 **「OBS 주소 복사」**를 누릅니다.
3. **OBS Studio** → 소스 `+` → **「브라우저」** 추가:
   - **URL**: 복사한 주소 붙여넣기 (예: `http://127.0.0.1:5174/`)
   - **너비 × 높이**: `864 × 1152` (전신) 또는 `900 × 900` (상반신 클로즈업)
   - **FPS**: `60`
   - 사용자 지정 CSS는 비워 두어도 기본 완전 투명으로 표시됩니다.
4. Studio(`5173`)에서 표정·액션·바람·캐릭터 변경·웹캠 트래킹을 조작하면 OBS 화면에 즉시 반영됩니다. *(단독 CLI 실행이 필요할 경우 `npm run build && npm run obs`도 계속 사용할 수 있습니다.)*

### OBS URL 쿼리 파라미터

| 파라미터 | 기본값 | 예시 | 설명 |
| --- | --- | --- | --- |
| `character` | `index.json` 기본값 | `?character=Claude-Ojou-sama` | 시작 시 고정할 캐릭터 ID 지정 |
| `zoom` | `1` | `?zoom=1.35` | 상반신/클로즈업 확대 배율 |
| `offsetY` | `0` | `?offsetY=120` | 확대 시 수직 프레이밍 오프셋 (px) |
| `bg` | `transparent` | `?bg=green` / `?bg=blue` | 투명 대신 `#00FF00` / `#0000FF` 크로마키 배경 사용 |
| `shadow` | `0` | `?shadow=1` | 발밑 바닥 그림자 표시 |

> **상반신 투명 오버레이 예시**: `http://127.0.0.1:5174/?character=DeepSeek-Maid&zoom=1.45&offsetY=180`

---

## 🤖 내장 AI 자동 분리 Agent Skill (`nb3-live2d-character-creator`)

저장소에 **Windows / macOS / Linux 전 플랫폼 호환** Agent Skill([`.agents/skills/nb3-live2d-character-creator/SKILL.md`](./.agents/skills/nb3-live2d-character-creator/SKILL.md))이 내장되어 있습니다.

> **⚠️ Nano Banana 3 필수 권장 및 경고 안내**
> **최상의 픽셀 고정 정렬, 잔여 테두리 없는 크로마키 분리, 화풍 일관성 및 12가지 표정 품질은 Nano Banana 3(`gemini-nano-banana-3`) 사용 시에만 보장됩니다.** 다른 이미지 생성 모델은 품질을 보장할 수 없으며, 본 Skill은 실행 전 모델을 자동 감지하여 Nano Banana 3가 아닐 경우 즉시 사용자에게 경고를 표시합니다.

### 6단계 자동 파이프라인
1. **ID 검증 & 해부학 구조 분석**: `^[A-Za-z_-]+$` 형식의 캐릭터 ID를 검증하고 배색에 맞는 크로마키 배경(그린/마젠타/블루)을 선택한 뒤, 캐릭터에 실제로 존재하는 부위만 분리합니다.
2. **Nano Banana 3 레이어 분리 & 12표정 시트 생성**: 가려진 목·어깨·뒷머리를 자연스럽게 보완하며 픽셀 고정 원화 시트와 6×2 12표정 시트를 생성합니다.
3. **물리 선형 크로마키 매팅 (`vlahos_matting.mjs`)**: 외부 의존성 없는 Node.js 물리 매팅으로 1–3 px 잔머리까지 깔끔하게 보존합니다.
4. **10계층 얼굴 자동 분리 (`extract_face_parts.mjs`)**: 눈 뜬 이미지와 흰자 이미지의 픽셀 차이를 분석해 동공·아이마스크·속눈썹·눈꺼풀·입을 자동 추출하고 정확한 `rig` 좌표를 산출합니다.
5. **4개 언어 `character.json` 작성**: `zh / en / ja / ko` 4개 언어의 UI 라벨, 표정, 액션 및 캐릭터 대사를 자동 생성합니다.
6. **검증 및 인덱스 자동 등록 (`validate_pack.mjs`)**:
   ```bash
   node .agents/skills/nb3-live2d-character-creator/scripts/validate_pack.mjs <ID> --generate-manifest --register
   ```

### 호출 프롬프트 예시
Antigravity 등 Agent Skill 지원 도구에서 본 프로젝트를 열고 일러스트를 첨부한 뒤 입력하세요:

> `/nb3-live2d-character-creator`를 사용해 이 캐릭터를 완성된 Live2D 캐릭터 팩으로 분리·패키징해 주세요. 캐릭터 ID: `Sakura-Maid`, 이름: `사쿠라 메이드`

---

## 📜 라이선스 및 저작권

| 범위 | 라이선스 | 허용 사항 | 제한 및 금지 사항 |
| --- | --- | --- | --- |
| **소스 코드 · WebGL2 엔진 · 스크립트 · Skill** | **[GNU AGPL-3.0](./LICENSE)** | 학습, 수정, 배포 및 커뮤니티 기여 | 수정 버전을 네트워크/웹 서비스로 제공할 경우 **수정된 전체 소스 코드를 AGPL-3.0으로 공개**하고 저작권 표시를 유지해야 함 |
| **오리지널 `Pandeer-chan-Q` 아트워크 & 레이어 PNG** | **All Rights Reserved** © [vonzoxo](https://x.com/vonzoxo) ([ASSETS_LICENSE.md](./ASSETS_LICENSE.md)) | 본 저장소와 함께 로컬에서 비상업적 체험·테스트 용도만 허용 | **상업적 이용 금지**, 레이어 단독 추출 금지, 버튜버 방송/도용 금지, AI 학습 및 재배포 금지 |
| **오픈소스 데모 팩 (`DeepSeek-Maid`, `Claude-Ojou-sama`)** | **비공식 팬메이드 오픈소스 데모** ([ASSETS_LICENSE.md](./ASSETS_LICENSE.md)) | 학습, 테스트 및 다양한 비율 엔진 데모 용도 | **DeepSeek·Anthropic과 무관한 비공식 팬메이드 캐릭터**이며 관련 상표는 각 권리자에게 귀속됩니다. 상업적 이용 및 공식 사칭 금지 |

---

<div align="center">

Made with ❤️ by **[vonzoxo](https://x.com/vonzoxo)**

</div>
