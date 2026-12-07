# 고양이 사냥 모션 케이스 (실사 레퍼런스 기반)

작성: 2026-12-07 (Asia/Seoul)  
목적: 1인칭 낚시대 장난감 게임에서 **좌우 빠른 앞발 사냥 / 점프 앞발 캐치 / 숨숨집 숨기**를 세분하고, 팔·다리·루어 상호작용을 상태머신에 바로 넣을 수 있게 정리.

레퍼런스 원본: `assets/reference/cat-hunting-live/`

| 파일 | 요지 |
| --- | --- |
| `01-jump-reach-side.png` | 공중 신장, 앞발 뻗어 도달, 발가락 벌림 |
| `02-stalk-crouch-side.png` | 낮게 웅크림·추적 준비 |
| `03-reach-up-paw.png` | 한쪽 앞발 상향 스와이프/리치 |
| `04-catch-hold-mouth.png` | 잡은 뒤 응시(성공 홀드 표정) |
| `05-stalk-front-low.png` | 정면 낮은 자세, 플레이어(루어) 록온 |
| `06-jump-splay-paws.png` | 점프 피크, 양 앞발 벌려 감싸기 |
| `07-catch-black-mouth.png` | 캐치 성공 후 중심 고정 |
| `08-pounce-ready-arch.png` | 등 아치·앞발 전진 장전 |
| `09-dual-jump-catch.png` | 리치 → 양발로 감싸 끌어당김 |

---

## 0. 대분류 3가지

```text
A. GroundHunt   낮게 이동하며 앞발로 빠르게 좌우 사냥
B. JumpCatch    점프해서 앞발로 루어를 낚아챔
C. HideRetreat  배경 숨숨집(캣하우스/타워 구멍)으로 숨음
```

공통 규칙
- **시선은 루어에 고정**(머리 IK). 몸만 좌우/점프.
- 캐치 판정은 **앞발 볼륨 ∩ 루어** (입은 성공 연출용, 1차 판정은 발).
- 잡은 뒤 `CatchHold` 동안 루어를 발(또는 가슴 앞)에 짧게 고정 → 손 입력 무시/약화 → 해제 후 재시작.

---

## A. GroundHunt — 앞발로 빠르게 좌우 사냥

### A0. PrepLock (관심·록온)
- 근거: `02`, `05`
- 몸: 배·가슴이 바닥에 가깝게, 어깨 앞으로, 머리 낮음
- 앞발: 가슴 아래 접힘, 한쪽이 반 보 앞
- 뒷발: 깊게 굽혀 장전
- 꼬리: 낮거나 미세 흔들림
- 트리거: 루어가 관심 반경 진입 + 높이 낮음(대략 어깨 이하)

### A1. ShuffleTrack (좌우 빠른 이동)
- 근거: `02` → 좌우로 무게 이동하는 확장
- 몸: 낮은 자세 유지, 골반은 안정, **상체만 살짝 요(yaw)**
- 앞발: 짧은 스텝(셔플). 지지발 고정 + 반대발이 루어 X쪽으로 빠르게 내딛음
- 뒷발: 작은 스텝으로 따라감(폭발 점프는 안 함)
- 루어 관계: 루어 X를 추종하되, One Euro로 손 지터는 걸러진 목표만 따라감
- 트리거: `PrepLock` 유지 + `|lure.x - cat.x|` 큼 + 루어 높이 낮음 + 수평 속도 큼

### A2. SwipeOut (바깥→안쪽 앞발 훅)
- 근거: `03` (한쪽 앞발 신장 + 발가락 벌림)
- 지지: 반대 앞발 + 뒷발에 무게
- 공격 발: 어깨에서 직선으로 뻗음 → **발가락 스플레이** → 안쪽(몸 중심선)으로 훅
- 몸: 가슴이 루어 쪽으로 열리며 살짝 트위스트
- 루어: 발 끝 구 콜라이더가 루어를 스치면 `PinUnderPaw` 후보
- 좌/우: `SwipeL` / `SwipeR` (루어가 몸 중심 대비 어느 쪽인지)

### A3. PinUnderPaw (발로 덮어 누름)
- 근거: `08`의 앞발 전진 + `09` 오른 고양이의 “끌어안기”를 바닥 버전으로
- 한 발 또는 양 발이 루어를 바닥/허공에서 덮음
- 성공 시 → `CatchHold` (짧게 정지, 루어 페어런트)

### A 실패/취소
- 루어가 급상승 → `B0 CrouchLoad`로 전환 가능
- 손 손실 N프레임 → Idle
- 스와이프 미스 → 짧은 쿨다운 후 `ShuffleTrack`

---

## B. JumpCatch — 점프해서 앞발로 캐치

### B0. CrouchLoad (장전)
- 근거: `02`, `05`, `08`
- 등: 아치(스프링), 엉덩이 업 / 머리·어깨 다운
- 앞발: 나란히 앞 또는 가슴 밑
- 뒷발: 깊게 접혀 추진 준비
- 시선: 루어가 머리 위면 목만 살짝 들어 올림
- 트리거: 루어 높이↑ 또는 수직 속도↑ + 거리 근접

### B1. LaunchStretch (이륙·신장)
- 근거: `01`, `06`, `09` 왼쪽 고양이
- 뒷발 푸시오프 → 몸통 대각/수직으로 신장
- 앞발: 앞으로·위로 뻗기 시작(아직 감싸기 전)
- 꼬리: 방향타처럼 뒤/옆으로

### B2. ReachSplay (피크 리치)
- 근거: `01`, `06`
- 양 앞발 비대칭 신장, **발가락 최대 스플레이**(히트박스 확대)
- 머리·목: 루어를 지나치지 않게 정렬
- 이 프레임이 캐치 판정 윈도우의 중심

### B3. ClaspPull (감싸 끌어당김)
- 근거: `09` 오른쪽 고양이
- 양 발이 루어를 감싸 가슴/얼굴 쪽으로 모음
- (연출) 입 벌림/짧은 바이트는 성공 피드백용, **판정은 발 우선**
- 줄(낚싯줄)이 팽팽해지는 느낌 → 루어에 하방 힘/스프링

### B4. CatchHold / Land
- 근거: `04`, `07` (성공 응시)
- 착지 또는 공중 홀드 후 착지
- 루어를 0.8~1.5초 고정 → Release → GroundHunt 또는 Idle

### B 실패
- 피크에서 미스 → 착지 리커버리 포즈 → 쿨다운

---

## C. HideRetreat — 숨숨집으로 숨기

배경에 캣타워 하우스/숨숨집 입구를 상호작용 포인트로 둠.

### C0. BreakContact (관심 끊기 신호)
- 트리거 예: 루어 장시간 정지, 연속 미스, 랜덤 쿨다운, 또는 “지쳤음” 타이머
- 시선이 루어에서 숨숨집 입구로 짧은 전환

### C1. LowCrawl (납작 이동)
- 근거: `02`, `05`의 낮은 실루엣
- 몸을 더 납작하게, 팔다리를 짧게 접어 입구 쪽으로 이동
- 앞발은 스와이프가 아니라 **기어가는 스텝**

### C2. EnterHide (진입)
- 엉덩이→머리 또는 머리 먼저 진입(연출 선택)
- 몸 스케일/클리핑으로 구멍 안으로 사라짐

### C3. PeekHide (엿보기, 선택)
- 구멍 밖으로 눈·귀만, 루어가 다시 자극이면 `A0`/`B0`로 복귀
- 안 나오면 타이머 후 재등장(`ExitHide`)

### C4. ExitHide
- 낮은 자세로 나와 `PrepLock` 또는 `Idle`

---

## 1인칭 구도에서의 가시성 메모

| 부위 | FP에서 |
| --- | --- |
| 머리·눈 | 항상 중요(록온) |
| 앞발 | 스와이프/점프 캐치의 주인공 — 화면 중앙~하단 |
| 몸통·엉덩이 | 웅크림/점프 실루엣 |
| 뒷발 | 점프 이륙 때 짧게 보임 |
| 꼬리 | 측면 이동·점프 때 밸런스 힌트(항상 풀로 안 보여도 됨) |
| 숨숨집 | 화면 좌/우 배경 소품, 진입 연출용 |

낚시대: 막대·라인 **절반**, 루어 **전체** (기존 구도 유지).

---

## 상태머신 초안 (구현 매핑)

```text
Idle
  └─(루어 접근)─► PrepLock
PrepLock
  ├─(낮고 좌우 빠름)─► ShuffleTrack ⇄ SwipeOut ─(히트)─► PinUnderPaw ─► CatchHold
  ├─(높음/위로 튐)─► CrouchLoad ─► LaunchStretch ─► ReachSplay ─(히트)─► ClaspPull ─► CatchHold
  └─(지침/랜덤)─► BreakContact ─► LowCrawl ─► EnterHide ⇄ PeekHide ─► ExitHide
CatchHold ─(타이머)─► Release ─► PrepLock / Idle
```

코드 쪽 기존 상태 대응(리팩터 가이드)
- `interested` ≈ PrepLock  
- `track` ≈ ShuffleTrack  
- `swipeL/R` ≈ SwipeOut  
- `crouch` ≈ CrouchLoad  
- `jump` ≈ LaunchStretch + ReachSplay  
- `catchHold` ≈ ClaspPull 직후 Hold  
- **신규**: `pinUnderPaw`, `hideCrawl`, `hideEnter`, `hidePeek`

---

## 팔다리 키프레임 요약 (절차 애니 파라미터)

### SwipeOut
1. plant 지지발  
2. attack 어깨 pitch ↑, yaw 바깥  
3. 손목/발 끝 splay scale ↑  
4. 안쪽 훅(yaw → 중심)  
5. 리코일

### JumpCatch
1. hip down, spine arch+  
2. hind extend (launch)  
3. both fore reach + splay  
4. fore converge (clasp)  
5. land squash

### Hide
1. spine flatten, limb tuck  
2. translate to den  
3. opacity/clip enter  
4. peek head yaw toward lure (optional)

---

## 다음 구현 우선순위

1. 상태 ID를 위 세분 케이스로 `CatAI`에 확장  
2. `ProceduralCat`에 splay/clasp/arch 파라미터 반영  
3. 씬에 숨숨집 콜라이더/입구 앵커 추가  
4. 캐치 성공 시 루어를 앞발 그룹에 페어런트
