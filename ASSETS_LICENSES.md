# 에셋 · 라이브러리 라이선스

상업 배포(Steam 등)를 고려한 현재 저장소 기준 목록입니다. GPL/AGPL 등 카피레프트 제약이 있는 의존성은 넣지 않았습니다.

| 항목 | 위치 | 라이선스 | 비고 |
| --- | --- | --- | --- |
| 게임 코드 | `src/` | MIT (루트 `LICENSE`) | 원저작자 DenimY |
| three.js | npm `three` | MIT | 렌더러 |
| @mediapipe/tasks-vision | npm + `public/mediapipe/wasm` | Apache-2.0 | Google AI Edge |
| hand_landmarker.task | `public/mediapipe/models/` | Apache-2.0 (MediaPipe 모델) | 오프라인 번들 |
| Vite / TypeScript | npm | MIT | 빌드 도구 |
| 절차적 고양이·방 메시 | 런타임 생성 | MIT (본 프로젝트) | GLB 교체 전 임시 |
| 레퍼런스 이미지 | `assets/reference/` | 본 프로젝트 제작물 (MIT와 동일 취급) | 아트 디렉션용, 런타임 필수 아님 |

## 교체 예정 에셋 주의

- 상업용 고양이 GLB를 추가할 때는 **상업 이용·재배포·개조·Steam 배포** 문구를 개별 확인하세요.
- Mixamo 오토리그는 쿼드러페드(고양이)에 부적합하며, 원본 파일 재배포 금지 조항이 있습니다.
- 타사 IP(예: 유명 캐릭터 캣) 모델은 사용하지 마세요.

## Steam 패키징 시

정적 `dist/`를 Electron 또는 Tauri로 감쌀 때, 위 MediaPipe wasm/모델과 폰트·텍스처가 설치 패키지에 포함되는지 확인하세요. CDN 로드는 없습니다.
