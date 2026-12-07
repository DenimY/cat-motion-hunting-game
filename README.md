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

## 오프라인 필수

CDN 없이 동작합니다.

- MediaPipe **wasm**: `public/mediapipe/wasm/`
- Hand Landmarker **모델**: `public/mediapipe/models/hand_landmarker.task`
- 3D는 절차적 메시(추후 GLB는 `public/models/` + breed `modelPath`)

`npm install` / `npm run vendor:mediapipe` 가 wasm을 `public/`으로 복사합니다. 모델은 최초 1회 다운로드되어 저장소에 포함됩니다.

## 실행

```bash
cd ~/Documents/Project/git/cat-motion-hunting-game
npm install
npm run dev          # localhost
npm run dev:host     # 같은 Wi-Fi 기기 접속용
```

빌드:

```bash
npm run build
npm run preview
```

### 카메라(보안 컨텍스트)

브라우저는 **localhost 또는 HTTPS** 에서만 `getUserMedia`를 허용합니다.

| 환경 | 방법 |
| --- | --- |
| 맥북/맥미니 | `npm run dev` → `http://localhost:5173` |
| 같은 Wi-Fi 아이폰 | 맥에서 `npm run dev:host` 후 터미널에 표시된 `http://<맥LAN-IP>:5173` — **HTTP는 iOS Safari에서 카메라가 막힐 수 있음** |
| 아이폰 HTTPS | [mkcert](https://github.com/FiloSottile/mkcert) 등으로 로컬 인증서를 만들고 Vite `server.https`에 연결, 또는 신뢰된 HTTPS 호스트에 `npm run build` 결과 배포 |
| 손 트래킹 불가 | HUD에서 손 트래킹 OFF, 또는 화면을 드래그(휠=깊이) |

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
