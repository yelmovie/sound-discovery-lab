# 권리 장부 · 울림도시 대작전 (11 sound)

2026-11-21 조사. 대상은 운영 빌드(앱 `bf402c8`, Workers `66a4456f`)에 실제로 들어가는 그림·영상·음악·효과음·목소리·글꼴이다(빌드는 `src/data.js`의 `assets` 목록 288개만 싣는다). 근거는 저장소 안 기록과 `_shared` 문서에서만 찾았고, 추측으로 채우지 않았다.

상태: **확인됨** = 출처·이용 조건·기록 파일이 모두 있음 / **근거 약함** = 만든 곳은 기록에 있으나 계약·요금제·프롬프트 같은 증빙이 저장소에 없음 / **출처 미확인** = 만든 곳이나 이용 조건을 기록에서 찾지 못함.

## 그림

| 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|---|
| `image/backgrounds/chatgpt_generated_017~026_*.jpg` 10장(장소 배경) | Codex(GPT 이미지) — 저장소 기록은 「사용자가 제공한 ChatGPT 생성 그림」 | 제공 시점 미기록(2026-11-05 이전이라 이 맥에 생성 로그 없음), 2026-10-29 PNG→JPEG 변환 | 유료 요금제(사용자 확인 2026-11-21(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → "전부 맞아"), `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | `docs/CREDITS.md` 「기존 제공 이미지 — 11개」, `docs/ASSET_INDEX.md`, 사용자 확인 2026-11-21(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → "전부 맞아"), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | 확인됨(사용자 확인) |
| `image/characters/chatgpt_generated_028_ee0700142c.jpg`(캐릭터 참고) | Codex(GPT 이미지) — 저장소 기록은 「사용자가 제공한 ChatGPT 생성 그림」 | 제공 시점 미기록(2026-11-05 이전이라 이 맥에 생성 로그 없음), 2026-10-29 PNG→JPEG 변환 | 유료 요금제(사용자 확인 2026-11-21(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → "전부 맞아"), `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | `docs/CREDITS.md` 「기존 제공 이미지 — 11개」, `docs/ASSET_INDEX.md`, 사용자 확인 2026-11-21(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → "전부 맞아"), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | 확인됨(사용자 확인) |
| `image/branding/title-logo.webp`(제목 로고) | 사용자 제공 `chatgpt_generated_029` PNG를 줄여 만든 파생본 | 2026-10-30 파생, 2026-11-14 최적화(`eeabaab`) | 원본 029와 같음: 유료 요금제(사용자 확인) | `docs/CREDITS.md` 「2026-10-30 파생 이미지」 | 확인됨(사용자 확인, 원본 029 기준) |
| `image/backgrounds/title-city.webp`(시작 화면 배경) | 배경 `chatgpt_generated_018`을 1440px·품질 .82로 줄인 파생본(새로 그린 그림 아님) | 2026-11-13~14, Codex 세션 `rollout-2026-11-13T21-43-10-01a1d4ee…`의 변환 스크립트(`chatgpt_generated_018_99f70fe2eb.jpg → title-city.webp`), 커밋 `eeabaab` | 원본 018과 같음: 유료 요금제(사용자 확인) | 세션 기록(`_shared/CODEX-IMAGE-RECORDS-20261121.md` 방법) | 확인됨(사용자 확인, 원본 018 기준) |
| `image/og/ullim-og.jpg`, `image/icons/icon-192·512.png` | 저장소 스크립트 `scripts/compose-share-art.swift`로 합성 | 2026-10-30 | 재료 018·title-logo(사용자 확인)·`pio-guide.svg`(자체 제작)의 조건을 따름 | `docs/CREDITS.md` 「2026-10-30 파생 이미지」 | 확인됨(재료 기준) |
| `image/generated/ullim-village.webp`(지도), `explorer-walk-lite.webp`·`bird-walk-lite.webp`(걷기 시트, 2026-11-21 손실 WebP 사본) | 내장 image_gen(OpenAI 이미지 생성) | 2026-10-22 생성 | 유료 요금제(생성 기록 + 사용자 확인 2026-11-21) | `image/generated/world-manifest.json`(서비스·프롬프트·원본 경로), `docs/CREDITS.md` 「이번 생성 이미지 — 13개」 | 확인됨(기록 + 사용자 확인) |
| `image/generated/core·ring·tuning-fork·fork-stand·drum·mallet·kalimba·tine·transmitter·receiver.png` 10장(실험 소품) | 내장 image_gen | 2026-10-22 생성 | 유료 요금제(생성 기록 + 사용자 확인 2026-11-21) | `image/generated/props-manifest.json`(프롬프트·검증 값) | 확인됨(기록 + 사용자 확인) |
| `image/generated/concepts/` 36개(개념·장면·악기·배지 그림) | 2026-10-28 내장 image_gen 13개 + 2026-11-17 GPT 이미지(Codex 내장 이미지 도구) | 2026-10-28, 2026-11-17 | 유료 요금제(생성 기록 + 사용자 확인 2026-11-21) | `image/generated/concepts/manifest.json`(프롬프트), `docs/CREDITS.md` | 확인됨(기록 + 사용자 확인) |
| `image/generated/run-stage/` 13개(3D 달리기 무대) | GPT 이미지(Codex 내장 이미지 도구) | 2026-11-17 | 유료 요금제(생성 기록 + 사용자 확인 2026-11-21) | `docs/RUN-STAGE-3D-PLAN-20261117.md` 「구현 결과」(프롬프트·파일), 원본 `.work/run-stage-20261117/` | 확인됨(기록 + 사용자 확인) |
| `image/generated/reward-cards/` 10개(성취 카드·썸네일) | GPT 이미지(Codex 내장 이미지 도구), 기존 캐릭터 시트·배경 참고 | 2026-11-18 | 유료 요금제(생성 기록 + 사용자 확인 2026-11-21) | `docs/CREDITS.md` 「성취 카드」, `_shared/reward-cards` | 확인됨(기록 + 사용자 확인) |
| `image/generated/map-villain-poses-left.webp`(지도 악당 방해 스피커 6칸) | Codex 내장 이미지 도구(`image_gen`) | 2026-11-13 21:07 UTC, Codex 세션 `rollout-2026-11-14T01-22-36-01a1d5b7…`의 `image_gen.generation` `exec-0abc89d6…`(「Create clean game-ready 2D pixel-style sprite animation frames…」, 08~11·16 악당 다시 그리기 묶음) → `_scratch/map-redraw-20261114/raw/11.png` → 시트로 묶음, 커밋 `9eb6f94` | 유료 요금제(생성 기록 + 사용자 확인 2026-11-21) | 세션 기록, `_scratch/map-redraw-20261114/README.md` | 확인됨(기록 + 사용자 확인) |
| `image/generated/map-hero-reaction.webp`·`map-ally-reaction.webp`(탐험가·삐오 반응 시트) | Codex 내장 이미지 도구(`image_gen`) | 2026-11-13 16:59 UTC, 같은 세션 `rollout-2026-11-14T01-22-36-01a1d5b7…`의 `image_gen` 호출(프롬프트 키 「11」: 「the ponytailed young explorer with chestnut hair… Pio, the bright blue small bird…」, 4열×3행) → 세션의 `sheet()` 스크립트로 두 시트로 나눔, 커밋 `ca0cd4d` | 유료 요금제(생성 기록 + 사용자 확인 2026-11-21) | 세션 기록 | 확인됨(기록 + 사용자 확인) |
| `image/generated/dialogue/pio.webp`(삐오 대화 초상 2칸) | Codex 내장 이미지 도구(`image_gen`) | 2026-11-12 12:51 UTC, Codex 세션 `rollout-2026-11-12T21-49-36-01a1cfce…`의 `image_gen.generation` `exec-a27b74b5…`(「dialogue portrait spritesheet… 2 columns by 1 row… Pio, a round sky-blue chibi sound bird…」, 참고 `bird-walk.webp`), `_scratch/npc-dialogue-plan-20261112/HANDOFF-5-16.md` 39행, 커밋 `2cdcd5a` | 유료 요금제(생성 기록 + 사용자 확인 2026-11-21) | 세션 기록 | 확인됨(기록 + 사용자 확인) |
| `image/generated/pio-guide.svg` | 코드로 직접 그린 자체 제작 SVG | 2026-10-22 | 자체 제작물 | `docs/CREDITS.md` 「v2.1 추가 자료」 | 확인됨 |
| `image/generated/map-noise-base.webp`(지도 방해 스피커 본거지), `image/generated/map-nodes/*.webp` 38개(메달·배지·별·게이지·보호막·폐허·타이밍 고리·공격 버튼·이펙트, 원본 6장을 잘라 만듦) | Codex(GPT 이미지, gpt-imagegen 스킬), 참고: 지도 캡처·기존 악당 스프라이트 | 2026-11-30, 원본 PNG·변환 스크립트 `.work/map-upgrade-20261130/`(git 제외), `docs/MAP-UPGRADE-20261130.md` | OpenAI 이용약관상 생성물 권리는 사용자에게 귀속 | 이 문서·`docs/MAP-UPGRADE-20261130.md` | 확인됨 |

## 영상

| 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|---|
| `media/concepts/*.mp4·jpg·vtt` 5편(개념 영상) | 프로젝트 소품·도형으로 Pillow 프레임 구성, FFmpeg 인코딩. 높낮이·전달·배려 편은 생성 그림 반영, 소리는 CC0 녹음 | 2026-10-22 제작, 2026-10-28 재렌더 | 재료 그림(Codex, 사용자 확인)과 CC0 녹음의 조건을 따름 | `docs/CREDITS.md` 「v2.1 추가 자료」, 「최신 추가 자료 · 2026-10-28」 | 확인됨(재료 기준, 자체 렌더) |
| `assets/map-encounters/map-finale.mp4`(지도 파이널) | 자체 렌더: 11번 지도 그림(`ullim-village`) 위에 글자 3줄을 `ffmpeg`로 합성(6초, 페이드) | 2026-11-14, `.tmp/font-later-20261114/render/finale/11.mp4`(배포 파일과 SHA256 같음)·`11.png`·`11-0~2.txt`, Codex 세션 `rollout-2026-11-14T01-22-36-01a1d5b7…`의 렌더 명령 | 재료 그림(Codex, 사용자 확인)과 CC0 녹음의 조건을 따름 | 렌더 결과 폴더·세션 기록 | 확인됨(재료 기준, 자체 렌더) |
| `media/intro/intro-ullim.mp4`·`.jpg`(인트로 영상, 2026-11-21 추가·16:30 최종) | 장면 그림: GPT 이미지(Codex 내장 이미지 도구). 영상 3컷: 구글 Flow Veo 3.1 Quality, 주 계정(PRO), 2026-11-21 11:20~11:40 KST. 소리: 영상 생성기 소리는 쓰지 않음 — 앱 배경 음악 `main-theme.mp3` + 앱 목소리 `el-guide-1`·`el-story-1`·`el-story-2`·`el-title-bubble`(ElevenLabs Aria). 자막: 공용 `burn.py`(주아체 OFL). 끝 카드: 앱 제목 로고 그대로(`scripts/films/make-cards.py`). 합성: `scripts/films/build-films.sh` | 2026-11-21, `docs/INTRO-FILM-20261121.md`, 큐 `docs/film-captions-20261121/intro.json`, 원본 `.work/film-20261121/` | 유료 요금제(GPT·Google AI Pro, 사용자 확인 2026-11-21), Flow 워터마크(Veo) 유지 | `docs/INTRO-FILM-20261121.md` | 확인됨(기록 + 사용자 확인) |
| `media/finale/final-ullim.mp4`·`.jpg`(파이널 영상, 2026-11-21 추가·2026-11-22 컷 E 교체) | 장면 그림: GPT 이미지. 컷 D·F: 구글 Flow Veo 3.1 Fast, **보조 계정 2**, 화면 요금제 표시 PRO, 2026-11-21 15:16(D)·15:21(F) KST. 컷 E: Gemini 앱 「동영상 만들기」(Veo), **보조 계정 3**, 화면 요금제 표시 PRO, 2026-11-22 06:15 KST, 시작 그림 final-2, 사용자 확인 2026-11-21 유료(2026-11-22 임시 판에서 교체. 낮 장면인 앞 6.0초를 8.0초로 늘려 씀, Gemini 워터마크 유지). 소리: 앱 배경 음악 `final-theme.mp3` + 앱 목소리 `el-final-title`·`el-final-core`·`el-ending-1`·`el-ending-2` + **새 녹음 `el-finale-thanks`**(ElevenLabs Aria `O2KReOFLpoR65nz6C9Se`, eleven_v4, flow `WkoC0iB8y3mrX1kUCg5F`, generation `gqvwAG2N5JcatjS0Uxsd`, 2026-11-21, -16.6 LUFS). 자막 `burn.py`, 끝 카드(소리 코어 그림·음표 꽃가루) `make-cards.py`, 합성 `build-films.sh` | 2026-11-21, `docs/INTRO-FILM-20261121.md`, 큐 `docs/film-captions-20261121/final.json`, 원본 `.work/film-20261121/` | 유료 요금제: Flow 화면 표시 PRO + 사용자 확인 2026-11-21 「둘 다 유료」, ElevenLabs Creator(유료, `_shared/voice-provenance-20261118.md`). Flow 워터마크 유지 | `docs/INTRO-FILM-20261121.md` | 확인됨(기록 + 사용자 확인) |

## 음악·효과음·실험음

| 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|---|
| `media/audio/bgm/main-theme.mp3`, `final-theme.mp3` | Suno(사용자 생성·제공) | 2026-11-17 | Suno Premier 유료 요금제 생성(2026-11-18 사용자 확인) | `docs/CREDITS.md` 도구·라이선스 표, 프롬프트 `_shared/music-prompts-10-16.html`, 원본 `references/suno` | 확인됨(요금제 화면 사본은 없음) |
| `media/audio/sfx/` 23개(악기 효과음·지도 전투음·카드 소리·발걸음) | Freesound CC0 원본을 과학34 공용 라이브러리에서 가공 | 2026-11-17~19 | CC0 1.0 | `media/audio/sfx/sources.json`(파일별 원본·저자·가공·CC0), `docs/CREDITS.md` | 확인됨 |
| `media/audio/experiments/` 5개(북·자·고무줄·소리굽쇠) | Freesound·Wikimedia·VCSL CC0 녹음 가공 | 2026-10-28 | CC0 1.0 | `media/audio/sources.json`, `docs/CREDITS.md` 「최신 추가 자료 · 2026-10-28」 | 확인됨 |
| `media/audio/place_wood.ogg`, `restore_chime.ogg` | VCSL(Versilian Studios) CC0 | 2026-10-28 | CC0 1.0 | `media/audio/sources.json`, VCSL 커밋 `c1ea7bc` 기록 | 확인됨 |
| `media/audio/maximize_008.ogg` | Kenney Interface Sounds 1.0 | 2026-10-22 | CC0 1.0 | `media/audio/License.txt` | 확인됨 |

## 목소리

| 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|---|
| `media/audio/voices/el-*.mp3` 140개(삐오·책 읽는 친구·방해 스피커 대사, 개념 해설. 2026-11-21 파이널 마지막 줄 `el-finale-thanks` 1개 추가, 기록은 파이널 영상 줄) | ElevenLabs `eleven_v4`(유료 Creator 요금제) | 2026-11-18 | 유료 요금제 상업 이용 | `docs/VOICE-FILL-20261118.json`(줄별 voiceId·generationId·SHA256), `_shared/voice-provenance-20261118.md`, `docs/CREDITS.md` 「캐릭터 음성 통일」 | 확인됨(요금제 화면 사본은 없음) |
| `media/audio/voices/el-*.mp3` 추가 231개(삐오: 볼륨 경기장 활동 5~8 안내와 공통 안내 51개, 나머지 네 시설의 안내·이야기 카드·3D 달리기 180개) | ElevenLabs `eleven_v4`(유료 Creator 요금제, 2026-12-17 구독 상태 확인) | 2026-12-17 | 유료 요금제 상업 이용 | `docs/VOICE-FILL-20261217.json`(줄별 voiceId·requestId·SHA256), `docs/CREDITS.md` 「캐릭터 음성 통일」 | 확인됨 |

## 글꼴·코드

| 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|---|
| `media/fonts/NanumSquareNeoTTF-*.woff2` 3개 | NAVER 나눔스퀘어 네오 공식 배포 | 2026-11-10 | SIL OFL 1.1 | `media/fonts/SOURCE.md`, `media/fonts/NanumSquareNeo-OFL.txt` | 확인됨 |
| `src/vendor/three/three.module.min.js` | three.js r170 | 2026-11-17 | MIT | `src/vendor/three/THREE-LICENSE.txt` | 확인됨 |

## 요약

- **출처 미확인 0줄**(2026-11-21 사용자 확인 뒤, 전 5줄). 2026-11-05 이전 그림(배경 10장, 캐릭터 시트, 로고 원본 029)은 생성 로그가 없어 사용자 확인으로 채웠고, 파생본(시작 화면 배경·로고·공유 썸네일·아이콘)은 원본을 따른다.
- 근거 약함 0줄: 생성 기록이 있던 그림의 빠진 요금제 근거를 사용자 확인 「모두 유료 요금제」로 채웠다.
- 영상 두 줄(개념 영상 5편, 지도 파이널)은 사용자 확인의 「영상은 제미나이」와 다르게 저장소 기록이 **Pillow·FFmpeg 자체 렌더**(지도 파이널은 렌더 결과와 해시 같음)를 가리킨다. 지침대로 저장소 증거를 따랐고, 이 어긋남은 보고한다. 재료 그림이 확인됐으므로 두 줄도 확인됨이다.
- 저장소 기록의 「ChatGPT 생성」(배경·캐릭터·로고 원본)과 사용자 확인의 「Codex(GPT)」는 같은 GPT 이미지 계열로 보고 어긋남으로 세지 않았다.
- 확인됨: 전부(그림·영상·효과음·실험음·배경음·목소리·글꼴·three.js·자체 SVG). 음악·효과음·목소리는 이번 확인 범위가 아니어서 원래 출처 문서대로다.

## 사용자가 줘야 하는 자료

1. (2026-11-21 사용자 확인으로 장부는 채움) 납품 때 붙일 증빙: OpenAI(ChatGPT/Codex) 요금제 화면 사본.
2. (3-2a에서 찾음) 지도 악당·반응 시트·삐오 초상·지도 파이널·시작 화면 배경의 생성·변환 기록은 위 표에 연결했다. 남은 것은 2026-11-05 이전 그림의 근거뿐이다.
3. (납품 증빙) 생성 기간(2026-10~11)의 OpenAI 구독 요금제 화면 사본.
4. ElevenLabs Creator, Suno Premier 요금제 화면 사본(생성 기간 포함).

사용자 확인으로 모든 그림이 장부에 연결되어, 결정(「출처 모르는 옛 그림: 자료가 있으면 장부에 연결, 없으면 새로 만들어 교체」)에 따라 새로 그릴 그림은 없다(`docs/reviews/IMAGE-NEEDS-20261121.md`).

## 2026-11-22 점검 (판매 준비)

- 표 26줄 모두 상태가 「확인됨」이다. 빈 칸·「미확인」·「확인 대기」·「출처 미확인」 줄은 0줄이라 채운 줄이 없다. 「출처 미확인 0줄」 요약 문구 안의 단어는 남은 줄이 아니다.
- 파이널 영상 컷 E는 이미 Gemini 앱(Veo) 영상(보조 계정 3, 2026-11-22)으로 적혀 있어 「임시 판」으로 남은 줄이 없다(`docs/INTRO-FILM-20261121.md`와 일치).
- 사용자 자료 대기: OpenAI(ChatGPT/Codex)·ElevenLabs Creator·Suno Premier 요금제 화면 사본, 구글 AI Pro(Flow·Gemini 앱) 요금제 화면 사본(주 계정·보조 계정 2·3). 장부 상태는 사용자 확인으로 확인됨이다.
- 앱 설정 창 자료 출처 문장 「기존 배경·캐릭터 · 사용자 제공 자료, 원본 라이선스 확인 필요」(`src/settings-content.js`)는 장부와 어긋난다. 코드는 건드리지 않았고 보고만 한다.

## 인증서 테두리 추가 · 2026-11-22

| 파일 | 제작 도구·소재 | 원본·프롬프트 | 상태 |
|---|---|---|---|
| `image/certificate-frame-20261122.webp` | Codex 기본 imagegen(GPT 이미지), 소리굽쇠·음파 리본·작은북·실 전화기·삐오 깃털. 글자 없음, 1회 생성, 1800×1273, 145,378 bytes | 2026-11-22. `image/source/certificate-20261122.png`, `image/source/PROMPT-11.txt` | 생성 도구·외장 파일 직접 확인. 기존 Codex 사용자 확인(2026-11-21), 요금제 증빙 대기 유지 |

- 추가 뒤 전체27줄, 출처 미확인·근거 약함0줄. 기존 장부의 미확인으로 서술된 설정 문구는 2026-11-22 맞추기에서 수정됐습니다.


## 2026-11-23 로컬 수정 대조

신규 외부 자산은 없다. 기존 이미지 위 SVG 표시·실험음 토글·실패 안내·최종 근거 힌트만 보완했고, `CREDITS.md`의 오래된 배경음·글꼴·3D 설명을 현재 장부에 맞췄다. 위 사용자 확인 상태나 실제 증빙 대기 항목을 임의로 완료 처리하지 않았다. 생성 기간 요금제 화면 사본과 저장소 밖 원본의 실제 확보는 기존처럼 별도 필요하다. 이번 변경은 로컬 커밋까지이며 운영 배포가 아니다.


## 세부 활동 고도화 그림 · 2026-12-01

| 파일 | 제작 도구·소재 | 원본·프롬프트 | 상태 |
|---|---|---|---|
| `image/generated/activity/ruler-blade.webp` (1200×88) | Codex 기본 imagegen(GPT 이미지, `gpt-imagegen` 스킬). 눈금 있는 청록 플라스틱 자, 글자·숫자 없음. 참고 그림: 기존 `concepts/ruler-base.webp` | 2026-12-01. 원본 `.work/activity-polish-20261201/ruler.png`(sha256 aec45ed3e7e3e191…), 프롬프트 `gen-all.sh` | 생성 도구·외장 파일 직접 확인. 요금제 증빙은 기존 대기 항목과 같음 |
| `image/generated/activity/signal-friends.webp` (1280×720) | 같은 도구. 경기장에 가까이·가운데·멀리 선 세 어린이(가상의 인물). 참고 그림: 기존 `care-scene-chair.webp`, 볼륨 경기장 배경 | 원본 `friends.png`(1b732ae1be6177e2…) | 위와 같음 |
| `image/generated/activity/react-quiet·react-ok·react-loud.webp`, `strength-1·2·3.webp` (각 220px) | 같은 도구. 반응 말풍선 3개와 북채 세기 그림 3개를 한 장으로 받아 잘랐다(`slice.mjs`) | 원본 `ui.png`(9b69af24e76b5fec…) | 위와 같음 |
| `image/backgrounds/noise-center-20261201.jpg` (1672×941) | 같은 도구. 소음 관리센터 독서 라운지 배경, 사람·글자 없음. 참고 그림: 기존 배경 025 | 원본 `center-bg.png`(65b4e6ae3e0ebc8d…) | 위와 같음 |

- 변환(자르기·크기·webp/jpg)은 `.work/activity-polish-20261201/convert.mjs`. 원본 PNG는 git 제외 폴더에 둔다. 내장 드라이브의 생성 임시 원본 4개는 화면 적용을 확인한 뒤 2026-12-01에 지웠다(`gpt-image.sh -l`에 11번 항목 0개).
- 활동 17~20의 배경이었던 `chatgpt_generated_025_e972cdea3c.jpg`·`026_f04b11de8f.jpg`는 더 쓰지 않는다(파일은 저장소에 그대로 둠, 빌드에는 포함되지 않음).
- 효과음(2026-12-01 저녁~밤): 전달·소음 장면의 대상 소리 10개를 `media/audio/experiments/`에 넣었다. 상세(작성자·주소·구간·해시)는 `media/audio/experiments/sources.json`.
  - 픽사베이 9개(`hammer·sing·hey·stones·metal·dolphin·cheer·chair·phone.ogg`): Pixabay Content License. 사용자 지시(「픽사베이에서 저작권없는 소리 가져오고」)로 어사이드가 후보 24개의 페이지·작성자·라이선스 줄·음원 주소를 수집했고, 음원은 외장 SSD로 직접 받아 이어샷으로 골랐다. 라이선스 요약 문구는 어사이드가 사용자 브라우저에서 읽어 온 인용이고, 직접 받아 대조하려 했으나 HTTP 403으로 막혀 다시 읽지 못했다. **CC0가 아니다**(단독 재배포·판매 금지 조건). 상태: 출처·라이선스 표기 확인, 원문 재확인은 사용자 확인 대기.
  - Suno 1개(`whistle.ogg`): `sounds-create`, Premier Plan 연간(계정 조회). 같은 날 Suno로 만든 돌고래·의자·응원 3개는 이어샷 판정이 나빠(돌고래 z +1.2, 응원은 비명으로 읽힘) 픽사베이 녹음으로 바꿨고 앱에서 쓰지 않는다(원본 wav는 `.work/activity-polish-20261201/suno/`).
  - 음성 2줄 다시 만듦(`el-hint-6-1.mp3`, `el-hint-6-3.mp3`): ElevenLabs Creator, 같은 목소리(Aria)·`eleven_v4`, flow `uqEp86hXBxu6Rw6Wr89D`. 기록은 `docs/VOICE-FILL-20261118.json`.
- 그림(2026-12-01 밤, 120점 고도화): 성취 메달 3장 `image/generated/record/level-solo·level-helped·level-trying.webp`. GPT 이미지(Codex 내장 이미지 도구, `gpt-imagegen` 스킬), 참고 그림은 이 앱의 `map-nodes/medal-treasure.webp`·`activity/react-ok.webp`, 프롬프트는 `.work/score-120-20261201/gen.sh`. 한 장으로 받아 세 개로 잘라 webp로 넣었다. 글자 없음.
- 픽사베이 라이선스 재확인(2026-12-01 밤): https://pixabay.com/service/license-summary/ 를 직접 읽음. 무료 사용·출처 표시 불필요·수정 허용, 금지는 「손대지 않은 단독 배포·판매」 등. 소리를 앱 안에 넣어 쓰는 것은 금지 항목이 아니다.
- 픽사베이 원본 페이지 확인(2026-12-02): 쓰는 소리 8개 페이지(`phone`은 `hey`와 같은 원본)를 어사이드로 사용자 브라우저에서 열어 읽음. 8개 모두 열렸고 제목·업로더가 `sources.json`과 같으며 라이선스 줄은 모두 「Free for use under the Pixabay Content License」. 망치 페이지는 크롬에서도 직접 열어 제목과 「Content License」 링크를 봤다(나머지 7개는 크롬 확장 탭 오류로 직접 대조하지 못함). 결과 원문 `.tmp/activity-finish-20261202/aside-license.json`. 앱 안에 넣어 쓰는 것은 요약 페이지의 금지 항목(손대지 않은 단독 배포·판매)에 해당하지 않아 교체하지 않았다.

## 활동 4·6·8과 소리 코어 그림 · 2026-12-24

| 파일 (`image/generated/activity/`) | 내용 | 원본 PNG(`.tmp/rhythm-art-20261224/`, git 제외)·sha256 | 상태 |
|---|---|---|---|
| `signal-ring·signal-rest.webp` | 울리는 소리굽쇠(떨림)와 손으로 잡아 멈춘 소리굽쇠(쉼). 활동 4 | `ring-v1.png` 5667d7b3a5806a15…, `rest-v1.png` 5a452318044a08ad… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `sound-booth.webp` | 북을 넣어 두는 소리 없는 유리방 안쪽. 활동 6 | `booth-v1.png` 8d0d3c176a1b8160… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `puppet-stage.webp` | 막대 인형극 무대. 활동 8 | `stage-v1.png` a4f309f7c46fcc03… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `puppet-mouse·puppet-puppy·puppet-elephant.webp` | 펠트 막대 인형 생쥐·강아지·코끼리. 활동 8 | `mouse-v1.png` e58236ec4cd58ded…, `puppy-v1.png` 63b5f90726fe3f5e…, `elephant-v1.png` e78b8c5059909dea… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `core-1~5.webp (각 960×720)` | 소리 코어 복구 문제 다섯 개의 상황 그림. 참고 그림: 이 앱의 `reward-cards/card-1-0.webp`(주인공·삐오). 정답을 보여 주지 않는 장면만 | `core1-v1.png` 65316a299c40aa80…, `core2-v1.png` 88fd987d5c429d0d…, `core3-v1.png` 23fc47005f114fad…, `core4-v1.png` 94b231f7b5a48999…, `core5-v1.png` 17496300a18e5e3a… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |

- 프롬프트는 같은 폴더의 `make.sh`·`make-final.sh`, 변환(배경 정리·자르기·webp)은 `clean.py`·`core.py`. 그림 속 글자 없음.
- 지도 전선 위 신호 그림 `map-nodes/pulse.webp`는 지그재그 선이 꺾은선 그래프처럼 보여 지우고 코드로 그린 둥근 물결로 바꿨다(`src/map-nodes.js`).
- 음성 23줄: ElevenLabs, 기록은 `docs/VOICE-FILL-20261224.json`.

## 2026-12-25 고도화에서 새로 만든 그림 10장·음성 31줄

| 파일(`image/generated/activity/`) | 쓰임 | 원본(`.tmp/up-20261225/way/`) SHA-256 앞 16자 | 출처 |
|---|---|---|---|
| `way-phone-cut.webp` | 실 전화기의 실을 손으로 잡은 장면. 활동 16. 참고 그림: 이 앱의 `concepts/string-telephone.webp` | `phone-cut.png` ffb17bfb888fc612… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `way-bar-on.webp` | 철봉에 귀를 붙인 장면. 활동 16. 참고 그림: 이 앱의 철봉 그림 | `bar-on.png` 8cee491428ca6d07… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `way-bar-off.webp` | 철봉에서 귀를 뗀 장면. 활동 16. 참고 그림: `bar-on.png` | `bar-off.png` 78822c740a4397a4… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `chime-long.webp` · `chime-middle.webp` · `chime-short.webp` | 지도의 세 음 신호 막대. 한 원본의 가운데를 잘라 세 길이로 맞춤. 참고 그림: 이 앱의 `ruler-blade.webp`, `signal-ring.webp` | `../art/chime-bar.png` abde80bf6ce977e6… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `concepts/care-done-chair.webp` | 의자 다리에 패드를 붙인 뒤의 도서관. 활동 19 · 활동 20 문장 카드판. 참고 그림: 이 앱의 `concepts/care-scene-chair.webp` | `../care/done-chair.png` fadb512ebebe5870… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `concepts/care-done-music.webp` | 복도 스피커 소리를 줄인 뒤의 교실. 활동 19 · 활동 20 문장 카드판. 참고 그림: 이 앱의 `concepts/care-scene-music.webp` | `../care/done-music.png` f4cc5abada8598f3… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `concepts/care-done-drum.webp` | 북 연습과 독서 시간을 나눈 뒤. 활동 19. 참고 그림: 이 앱의 `concepts/care-scene-drum.webp` | `../care/done-drum.png` 5b011ac6df29b718… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |
| `concepts/care-done-cheer.webp` | 운동장으로 옮겨 응원하는 장면. 활동 19. 참고 그림: 이 앱의 `concepts/care-scene-cheer.webp` | `../care/done-cheer.png` 8122d21e6065ea9c… | Codex 내장 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬). 요금제 증빙은 기존 대기 항목과 같음 |

- 프롬프트는 `.tmp/up-20261225/way-gen.sh`, 해결 장면 네 장은 `.tmp/up-20261225/care-gen.sh`. 그림 속 글자 없음.
- 음성 31줄(그중 다섯 줄은 점검 뒤 다시 쓴 말, 파일 이름 끝 `-20261225b`): ElevenLabs, 기록은 `docs/VOICE-FILL-20261225.json`.
- 2026-12-26: `media/audio/voices/el-melody-other.mp3`는 새로 만든 음성이 아니라 이 앱의 `el-melody-miss-1.mp3`(ElevenLabs, 기존 기록) 0~1.82초를 자른 것.
- 2026-12-26: `el-rhythm-rest-2.mp3`·`el-rhythm-which.mp3`도 새로 만든 음성이 아니라 `el-rhythm-miss-3-2.mp3`(ElevenLabs, 기존 기록)를 0~5.3초, 5.5초~끝으로 나눈 것.
