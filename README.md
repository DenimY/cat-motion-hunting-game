# Cat Motion Hunting

아이들과 고양이를 좋아하는 사람을 위한 **1인칭 카메라 모션 게임**.  
웹캠/폰 카메라 손 모션(또는 마우스·터치 폴백)으로 낚시대 장난감을 움직이면, 툰 셰이딩 고양이가 따라보고·추적·점프·앞발 잡기 동작을 합니다.

## 선택한 스택과 이유

| 선택 | 이유 |
| --- | --- |
| **TypeScript (strict) + Vite** | 빠른 핫리로드, 정적 빌드, Electron/Tauri로 감싸기 쉬운 `dist/` |
| **Three.js (WebGL 기본)** | 모션 웹 게임 레퍼런스가 많고, `MeshToonMaterial`·GLTF·AnimationMixer가 성숙. WebGPURenderer 전환 여지 유지 |
| **@mediapipe/tasks-vision Hand Landmarker** | 온디바이스 21점 손 추적 사실상 표준, Apache-2.0, wasm/모델 로컬 번들 가능 |
| **React 없음** | HUD가 단순해 가벼운 DOM으로 충분 |
| **게임 코어 분리 (`src/core`)** | 플랫폼 독립 — 웹 셸과 이후 데스크톱 래퍼가 동일 루프를 호출 |

고양이 애니메이션 경로: GLB 스켈레탈 + `AnimationMixer` 크로스페이드(로더 준비됨) / 현재 MVP는 절차적 임시 고양이 + 머리 추적·꼬리·앞발 보정. 툰: `MeshToonMaterial` + inverted-hull 아웃라인 + 림 힌트.

## 시점 · 구도 (1인칭)

요리 게임 같은 **1인칭 시점/구도**를 참고합니다(콘텐츠는 고양이 장난감).

- 카메라: 눈높이에서 바닥의 놀이 존을 살짝 내려다봄
- 화면 하단: 낚시대 막대·라인은 **절반 정도만** 보임
- 루어(깃털): **항상 전체**가 보이도록 플레이 볼륨 안에서 이동
- 배경: 어린이집 느낌의 파스텔 매트 + 캣타워 + 스크래쳐

### 스프라이트 시트에 대해

순수 스프라이트 시트(상태별 프레임 컷)는 자연스러운 사냥 모션(머리 추적·크로스페이드·부분 블렌딩)을 만들기 어렵고 아트 작업량이 큽니다.  
이 프로젝트는 **부위 피벗 기반 절차 애니(현재)** → 이후 **GLB 스켈레탈 + AnimationMixer** 경로를 권장합니다. 2D 카툰 룩은 툰 머티리얼/아웃라인으로 맞춥니다.

## 오프라인 필수

CDN 없이 동작합니다.

- MediaPipe **wasm**: `public/mediapipe/wasm/`
- Hand Landmarker **모델**: `public/mediapipe/models/hand_landmarker.task`
- 3D는 절차적 메시(추후 GLB는 `public/models/` + breed `modelPath`)

`npm install` / `npm run vendor:mediapipe` 가 wasm을 `public/`으로 복사합니다. 모델은 최초 1회 다운로드되어 저장소에 포함됩니다.

## git에 올라가면 안 되는 파일

이 레포는 아래를 `.gitignore`로 제외합니다.

- `node_modules/`
- `dist/`
- `.env`, `.env.*`
- `coverage/`, `*.log`
- `.idea/`, `.vscode/` (IDE 설정)
- `certs/` (로컬 HTTPS용 키/인증서 — mkcert로 생성)

반대로, **오프라인 필수** 때문에 다음 파일들은 의도적으로 커밋했습니다.

- `public/mediapipe/wasm/`
- `public/mediapipe/models/hand_landmarker.task`

## 시작 화면 · 로딩

앱 실행 시 **시작 화면**이 먼저 보입니다.

- 중앙: 영문 타이틀 `Cat Motion Hunting`
- 비주얼: 루어(깃털)를 물고 플레이어를 바라보는 검은 고양이
- 하단: 작은 로딩 바
- 최소 로딩 시간 기본값 **1초** (`MIN_LOADING_MS` in `src/ui/LoadingScreen.ts`) — MediaPipe 초기화와 병렬로 진행

## 실행


```bash
cd ~/Documents/Project/git/cat-motion-hunting-game
npm install
npm run dev          # localhost
npm run dev:host     # 같은 Wi-Fi 기기 접속용
npm run dev:https   # iPhone Safari 카메라용 HTTPS (mkcert 필요)
```

빌드:

```bash
npm run build
npm run preview
```

### 카메라(보안 컨텍스트)

브라우저 카메라(`getUserMedia`)는 **secure context**(HTTPS 또는 localhost)에서만 동작합니다.

#### 맥/맥미니(로컬)
- `npm run dev` 후 `http://localhost:5173`

#### 같은 Wi-Fi에서 아이폰 접속(HTTP)
- `npm run dev:host`
- iPhone Safari에서 `http://<맥LAN-IP>:5173` 접속

> iOS Safari는 기기/버전에 따라 HTTP 카메라가 막힐 수 있습니다. 이 경우 아래 HTTPS 절차로 전환하세요.

#### iPhone Safari 카메라용 HTTPS (로컬)

1) mkcert 준비:
```bash
brew install mkcert
mkcert -install
mkdir -p certs
mkcert -key-file certs/localhost-key.pem -cert-file certs/localhost.pem localhost 127.0.0.1
```

2) HTTPS로 실행:
```bash
npm run dev:https
```

3) iPhone에서 `https://<맥LAN-IP>:5173` 접속 → 인증서 경고에서 예외(신뢰) 추가 → 카메라 권한 허용.

#### 손 트래킹이 안될 때(폴백)
- HUD의 **손 트래킹 OFF** 또는 카메라 실패 시 자동으로 **마우스/터치 드래그 + 휠(깊이)** 로 루어를 조작할 수 있습니다.

### TV / 외부 디스플레이

- **권장:** 맥/아이폰 → HDMI 미러링 (지연 최소)
- AirPlay 화면 미러링 (약간 지연 가능)
- 게임 내 **전체화면 / TV** 버튼 후 OS 미러

카메라는 “플레이어를 찍는 기기”에서 돌리고, TV는 그 화면을 크게 보여주는 구성입니다.

## 조작 · 품종 · 장난감

- **손:** 손바닥 위치 → 루어(깃털), 손 크기 → 깊이
- **마우스/터치:** 드래그로 루어, 휠로 앞뒤
- **품종:** 블랙(기본) / 화이트 / 치즈 / 렉돌 — `src/core/registries/breeds.ts` 에 추가
- **장난감:** 낚시대(깃털) — `src/core/registries/toys.ts` 에 추가
- **GLB 교체:** breed에 `modelPath`를 넣고 `public/` 아래 GLB 배치. 클립 이름: `idle`, `interested`, `track`, `crouch`, `jump`, `swipe_l`, `swipe_r`, `catch_hold`. `GlbCatLoader` + AnimationMixer 크로스페이드 사용. 실패 시 절차적 고양이로 폴백.

레퍼런스 아트: `assets/reference/backgrounds/`, `assets/reference/cat-motion/`.

## 데스크톱 / Steam 배포 경로 (이번 PR은 래퍼 미구현)

1. `npm run build` → 정적 `dist/`
2. **Electron** 또는 **Tauri**로 `dist/`를 로드하는 셸 작성 (게임 코어는 `src/core` 유지)
3. Steamworks: 업적/클라우드 세이브 등은 래퍼 프로세스(또는 preload bridge)에서 연동 — 웹 코어와 IPC로 분리
4. 에셋·폰트·MediaPipe 로컬 파일 라이선스 재확인 (`ASSETS_LICENSES.md`)
5. Steam 페이지/빌드 파이프라인에 플랫폼별 설치본 등록

## 라이선스

코드: MIT (`LICENSE`). 서드파티는 `ASSETS_LICENSES.md`.
