# 변경 이력 (Changelog)

이 파일은 `claude-code-ko` 확장의 주요 변경 사항을 기록합니다.

## [1.1.10] - 2026-12-24

### 추가
- 공식 `anthropic.claude-code` **v2.1.358** 대응 및 미치환 · 반한글 UI 문구 대규모 보강 (`data/translations.json` 3,863개 → 4,077개 항목, 신규 214건 추가 · `webview` 7건 승격 · 상위 템플릿 3건 문맥 보정)
  - `extension.js`: 실행 파일 오류(`file not found`, `permission denied`, `not a program this computer can run`), 프로세스 종료·저장 실패 상세 사유(`timed out after ${0}s`, `exited with code ${0}`, `killed by ${0}`, `more than 1 MB of output`, `stopped unexpectedly` 등), 디스크 할당량·용량 부족, 초기화 훅 미완료 반한글 조각(`which had not finished`, `none of which had finished`, `this hook`, `these hooks`), 설정 저장 대상(`the hook`, `the memory setting`, `the skill state`, `the Claude in Chrome setting`, `the sandbox setting`, `the permission rule`), 세션 간 메시지 자동 전달 안내, 피드백 제출 실패 사유 11건, Diff 비교 건너뜀 사유 4건 등 총 43건 반영 (`extension.js` 치환 497건 → 545건)
  - `webview/index.js`: AST 패처 보강으로 새로 드러난 훅 명령어 설정 폼(`Shell`, `Arguments (JSON array, optional; no shell when set)`, `bash where available, PowerShell on Windows without Git Bash`), 편집기 저장 토스트(`Opened in the editor. Choose where to save it.`, `Couldn’t save the file: ${0}`), 자동 모드 불가 시 계획 승인 거부 알림, 텍스트 선택 안내, 전체 보관 해제(`Unarchive all ${0} sessions`), 스킬 `on` 상태 설명 2건, 사용자 지정 출력 스타일 위저드(`Diagrams first` 등 `name` 단계 포함), 진행 상태 말줄임표 9건 추가(`Thinking...`, `Compacting…`, `Deleting…`, `Transcribing…`, `Uninstalling…`, `Working…`, `checking…`, `Moving…`, `Sending…`) 및 5건 `webview.any` 승격(`Stopping…`, `Saving…`, `Removing…`, `Updating…`, `Installing…`), 설정 출처·범위(`this project (just you)` · `shared project settings` 등), Fable·사용량 크레딧·주간 한도·초기화 조각, 세션 간 메시지 보류·삭제 사유, 모드 전환·크기·파일·인증 방식·Diff·중첩 에이전트 상태, 플러그인·마켓플레이스 관리 안내, Claude in Chrome 권한 요청 동작 설명 20건 등 총 171건 추가 (`webview/index.js` 치환 3,240건 → 3,450건)

### 변경
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.10`으로, `meta.sourceVersion`을 `2.1.358`로 갱신
- 코드 되감기 건너뜀 안내 및 마켓플레이스 제거 시 설치된 플러그인 안내 3건의 상위 템플릿을 내부 조각 번역과 자연스럽게 호응하도록 보정

### 수정
- **React 컴포넌트 prop 기본값(`AssignmentPattern`) 인식 추가**: `core/ast-patcher.js`의 `classifyUiContext`가 구조분해 파라미터 기본값(`closeTooltip="Close"`, `closeLabel="Skip"`, `closeLabel="Cancel"`, `label="Remove"`, `busyLabel="Removing…"` 등)을 UI 컨텍스트로 인식하도록 보강하고 `UI_PROP_KEYS`에 `busyLabel`, `learnMoreLabel`, `wordsIfEmpty` 3개 속성을 추가
- **금지 속성(`FORBIDDEN_PROP_KEYS` · `on*`)의 과도한 조상 차단 수정**: `isInsideUnsafeContext`가 `name`, `command`, `action`, `status`, `onClick`, `onSelect`, `fill` 같은 조상 프로퍼티 내부의 중첩 UI 객체(`Mr.name`, `dM.command`, `Unarchive session`)와 이벤트 콜백 안의 토스트·알림까지 차단하던 문제를 수정해 직속 프로퍼티 값에만 적용(`style`, `contains`, `variants`는 조상 차단 유지)하고, 이벤트 핸들러 판별을 `pk.startsWith("on")`에서 `/^on[A-Z]/`로 정교화해 `on:` 키의 스킬·조직 정책 설명 누락을 해결

## [1.1.9] - 2026-12-23

### 추가
- 공식 `anthropic.claude-code` **v2.1.356** 대응 및 미치환 UI 문구 보강 (`data/translations.json` 3,859개 → 3,863개 항목, `webview` 21건 승격)
  - `extension.js`: 세션 자동 보관 알림에서 영어로 남던 기간·개수 조각 4건(`${0} sessions`, `with no recent activity`, `with no activity in the last day`, `with no activity in the last ${0} days`) 번역 추가
  - `webview/index.js`: `strict` 버킷에 머물러 변수·배열·헬퍼 호출·기본값 위치에서 치환되지 않던 21건(`Runs what it judges lower-risk, blocks the rest, rarely asks`, `Open transcript`, `Remove bookmark`, `Replaces every match in the file.`, `Click to expand`, `Session paused`, `Started by ${0}`, `exit code ${0}`, `Cloud gateway`, `MCP tool`, `Not loaded`, `Trying again…`, `Authenticating…`, `browser tab`, `Show more`, `Show less`, `No output`, `Empty file`, `Not applied`, `Learn more`, `New group`)을 `webview.any`로 승격

### 변경
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.9`로, `meta.sourceVersion`을 `2.1.356`으로 갱신

### 수정
- **대화상자 래퍼 함수 AST 자동 탐지 추가**: `core/ast-patcher.js`에 `findDialogWrappers`를 추가해 `showWarningMessage` · `showErrorMessage` · `showInformationMessage` · `showQuickPick` · `showNotification`을 감싸는 래퍼 함수의 순수 포워딩 인자와 반환값 버튼 비교식을 자동 인식하도록 보강해, `extension.js` 세션 삭제 확인 · 불가 경고 모달 8건과 `Delete` 버튼 비교식 쌍 치환 누락을 해결

## [1.1.8] - 2026-12-22

### 추가
- 공식 `anthropic.claude-code` **v2.1.354** 기준 신규 · 변경 미번역 문구 113건 반영 및 2건 승격 (`data/translations.json` 3,746개 → 3,859개 항목)
  - `package.json`: `claudeCode.systemNotifications` 운영 체제 알림 설정 설명 1건 반영 (총 164건 치환, 미번역 0건)
  - `extension.js`: 잠금 상태에서 음성 요청 허용 경고 모달(제목 · 상세 본문 · `Allow` 버튼 쌍 치환) 3건, 세션 사본 로그인 불일치 안내 1건, CA 인증서 오류 개정 문구, 음성 통화 세션 기본 제목(`Voice call`), Git 원격 저장소 가져오기 차단 오류 5건, 세션 자동 삭제 기간 안내(`1 day`, `${0} days`, 기본·사용자 지정 안내) 4건 및 알림 버튼(`Open Settings`, `Learn More`) 2건, 원격 창 Claude Code Voice 설치·호환성·Windows 마이크·무응답 오류 7건, 피드백 전송 로그인 전환·읽기 실패 사유 2건 총 26건 반영
  - `webview/index.js`: OS 시스템 알림 3건(`Claude needs your answer.`, `Claude is ready for your next message.`, `Claude Code stopped unexpectedly.`), 아티팩트 권한 질문 5건, 샌드박스 소켓·경로·Docker·허용 상태·차단 안내·버튼(`Always`, `Once`, `Socket`, `Path`, `Blocked `, `The sandbox blocked ${0}` 등) 15건, 세션 분기 선택 모달(`Where do you want to continue?`, `Fork and stay`, `Fork and move` 등) 및 분기 진행·오류·열기 버튼 안내 12건, 분기 불가 안내 2건(`Claude is still working…`, `There is nothing to fork yet.`)을 `webview.any`로 승격, 로그인 전환·만료 안내 및 Anthropic Console(API 키) 로그인 개편 문구 9건, 미전송 텍스트 복사·위쪽 화살표 복원·호스트 무응답 안내 5건, `crossSessionInbound` 설정 안내 3건 및 stdio 실패 로그 힌트 1건, 음성 통화 종료·잠금 중 음성 요청 설정·음성 안내 배너 5건, 세션 보관 기간 안내 및 링크 4건, 사용량 초기화(`resets `, `Use your reset`), 마켓플레이스 미추가 안내 2건, 명령 결과 의미(`Condition is false`, `Files differ`)·긴 출력·시간 초과·브랜치 표시·되감기·받아쓰기·추론 강도 슬라이더·접근성 설명·백그라운드 메시지 훅 차단 안내 등 총 86건 추가 반영

### 변경
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.8`로, `meta.sourceVersion`을 `2.1.354`로 갱신

### 수정
- **UI 속성 탐지 확장**: `core/ast-patcher.js`의 `UI_PROP_KEYS`에 `closeTooltip`, `closeLabel`, `aria-description`, `signInLabel`, `copyLabel` 5개 속성을 추가해 배너 닫기 툴팁(`Dismiss`, `Dismiss warning`, `Disconnect browser` 등)과 플러그인 다이얼로그 닫기 버튼(`Close`, `Cancel`)의 미치환 누락을 해결
- **표현식 없는 백틱 템플릿 리터럴 지원 및 태그 템플릿 보호**: `core/ast-patcher.js`에서 보간 표현식이 없는 `TemplateLiteral`도 `Literal`과 동일하게 AST 치환·미번역 추출하도록 보강하고, `TaggedTemplateExpression`의 `quasi`는 안전 필터로 제외

## [1.1.7] - 2026-12-17

### 추가
- 공식 `anthropic.claude-code` **v2.1.351** 기준 신규 · 변경 미번역 문구 37건 반영 (`data/translations.json` 3,709개 → 3,746개 항목)
  - `package.json`: `claudeCode.transcriptWidth` 설정의 `full` 너비 옵션 설명 추가 및 계획(plans) 포함 설명 개편 2건 반영 (총 163건 치환, 미번역 0건)
  - `extension.js`: 독립형 Claude Design 로그인 제거 후 Cloud gateway 로그인 경로에 남은 `The sign-in ended before it finished (${0}). Try again.`를 `extension.any`로 승격해 치환 유지
  - `webview/index.js`: 메모리 MCP 도구 카드 제목 7건(`Check memory`, `Check chat memory`, `Read memory`, `Read chat memory`, `Update memory`, `Check a preference`, `Add to memory`) 추가 및 `Delete memory`를 `webview.any`로 승격, 메모리 삭제 권한 요청 UI 5건(`Delete `, `this memory`, `these memories`, Claude 계정 삭제 · 로컬 사본 유지 안내), 충돌 후 재시작 · 자동 이어하기 안내 3건(`Claude Code stopped unexpectedly and will try to continue…`, `Claude Code restarted after a crash.`, `Continuing the interrupted step.`), 샌드박스 외부 명령 · 요청 허용 헤더 2건(`Run this command outside the sandbox?`, `Allow this request?`), 대기 작업 미실행 안내 2건(`Didn’t run ${0}`, `a queued action`), 피드백 양식 확인·안내 3건(`Nothing was sent. Read the notice in the form before you send again.`, `Checking whether a report can be sent…`, `Describe the issue`), MCP 서버 미로드 · 구성 수정 안내 2건(`No MCP servers loaded`, `Fix the config, then start a new session.`), 중지 단축키 힌트 개편 2건(`twice to stop`, `to stop`), 음성 통화 재연결 상태 2건(`Voice call reconnecting${0}`, `, microphone muted`), 실행 중 작업 배너 2건(`1 task still running…`, `${0} tasks still running…`), 채팅 응답 상태(`Replied in chat`), 플러그인 메타데이터 3건(`Installed elsewhere`, `Version: ${0}`, `Scope: ${0}`), 사용량 표시(`${0} spent`) 총 35건 반영

### 변경
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.7`로, `meta.sourceVersion`을 `2.1.351`로 갱신

## [1.1.6] - 2026-12-16

### 추가
- 공식 `anthropic.claude-code` **v2.1.348** 기준 신규 · 변경 미번역 문구 11건 반영 (`data/translations.json` 3,698개 → 3,709개 항목)
  - `extension.js`: 세션 데이터 삭제 실패 오류 알림(`Couldn’t delete some session data: ${0}`) 1건 추가 및 로그아웃 알림 상수화로 인해 누락된 2건(`Signed out of Claude`, `Signed out, but ${0} is still set…`)을 `extension.any`로 승격
  - `webview/index.js`: 원격 제어 연결 끊김 안내 및 세션별 끄기 메뉴(`Remote Control disconnected · …`, `Turn off Remote Control for this session`, `Stop this session from reconnecting to claude.ai/code`), Diff 탭 저장 버전 적용 안내(`Choosing Yes applies the version you saved in the diff tab.`), 2단계 코드 리뷰 상태·결과 문구(`Took a first look`, `Second look didn’t finish`, `No important findings`), 변경 사항 셸 명령 추적 개편 안내 2건(`No changes found. Some shell commands aren’t tracked.`, `May miss some files…`), 전송된 텍스트 보기 버튼 툴팁(`Show the text that was sent`) 10건 반영

### 변경
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.6`으로, `meta.sourceVersion`을 `2.1.348`로 갱신

### 수정
- **UI 대화상자 상수 변수 AST 탐지 보강**: v2.1.348에서 로그아웃 알림의 1단어 버튼(`Dismiss`) 등이 `var ySt = "Dismiss"` 형태로 상수 추출되면서 `strict` 치환에서 누락되던 문제를 해결하기 위해, `core/ast-patcher.js`에 `findUiBoundConstants`를 추가해 `showInformationMessage` · `showWarningMessage` · `showErrorMessage` · `showQuickPick` · `showNotification` 인자(및 반환값 비교식)에만 쓰이는 불변 문자열 상수를 `strict` UI 컨텍스트로 안전하게 인식하도록 보강

## [1.1.5] - 2026-12-15

### 추가
- 공식 `anthropic.claude-code` **v2.1.347** 기준 신규 · 변경 미번역 문구 53건 반영 (`data/translations.json` 3,645개 → 3,698개 항목)
  - `package.json`: `claudeCode.transcriptWidth` 설정 설명 및 너비 옵션 설명 3건 반영 (총 162건 치환, 미번역 0건)
  - `extension.js`: 베어 Git 저장소 브랜치 전환 안내, 미전송 텍스트 · 첨부 미복원 문구 2건, 원격 · 로컬 Claude Code Voice · 절전 · ALSA · OS · 애드온 복사 · macOS 데스크톱 · 오디오 연결 끊김 음성 통화 오류 10건, MCP 서버 위험 링크 · 입력 취소 경고 2건, Diff 변경 적용 실패 알림 및 버튼(`Open your version`, `Dismiss`) 3건 반영
  - `webview/index.js`: CodeHost 본인 계정 권한 요청(`Resolve as you` · `Comment as you` · `Re-run as you` · `Reply as you`, `Resolve thread ` · ` again on ` · `Post this ` · `, as you?`), 이전 메시지 불러오기 UI(`Show older messages` · `Loading older messages…` · 상태 안내 3건), MCP 서버 입력 · 링크 열기 요청 및 사칭 경고 · 버튼(`Open in browser` · `I’m done, continue`), 셸 명령 미추적 알림, 폴더 메모리 Claude 계정 이동 안내 개편, 백업 실패 복원 제외 안내 · 되감기 건너뛰기 사유 설명, 프롬프트 캐시 만료 후 비용 안내, 권한 요청 재시도 허용 문구 확장, 세션 라벨 툴팁 확장, 훅 차단 대상 일반화(`A hook blocked ${0}` · `the prompt`), 세션 삭제 버튼 툴팁, 음성 입력 상태(`Listening…` · `Starting…`) 31건 추가 및 기존 `Switch model`을 `webview.any`로 승격

### 변경
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.5`로, `meta.sourceVersion`을 `2.1.347`로 갱신
- CodeHost 재실행 요청(`Run <check> again on <repo>, as you?`)과 기존 터미널 실행 링크(`Run claude in terminal`)가 모두 자연스럽게 표시되도록 `webview.strict`의 `Run ` · ` in terminal` 번역을 보정

## [1.1.4] - 2026-12-11

### 추가
- 공식 `anthropic.claude-code` **v2.1.345** 기준 신규 · 변경 미번역 문구 37건 반영 (`data/translations.json` 3,608개 → 3,645개 항목)
  - `extension.js`: 편집기 재시작 환경 변수 로그아웃 안내, TLS 검사 프록시 사용량 이벤트 경고 개편 문구, 받아쓰기 세션 미실행 · 거부 · 컨테이너 · 호스트 인증 · 마이크 음소거 확인 안내 9건 반영
  - `webview/index.js`: 자동 모드 차단 평가(`Was this block right?` · `Yes` · `No, it was wrong` · `Add details` · `Marked as ${0}. Thanks.`), claude.ai 환경설정 제안(`Open again` · `${0} on claude.ai` · 브라우저 완료 안내 3건), API 키 CLI 승인 안내 3건, 세션 태그 전송 모달 · 조직 비용 추적 · 태그 설정 실패 안내 5건, MCP 이벤트 구독 요청, 메모리 Claude 계정 이동 안내, 컨텍스트 잔여량 개편 문구(` until auto-compact` 분리), 승인 전 끝까지 스크롤 일반화 문구, `/rewind` 안내, 백그라운드 작업 대기 상태, 플러그인 출시 버전 확인 실패, 스크린 리더 안내(`Enter now says No`) 28건 추가 및 기존 `Needs input`을 `webview.any`로 승격

### 변경
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.4`로, `meta.sourceVersion`을 `2.1.345`로 갱신

## [1.1.3] - 2026-12-10

### 추가
- 공식 `anthropic.claude-code` **v2.1.341** 기준 신규 · 변경 미번역 문구 41건 반영 (`data/translations.json` 3,567개 → 3,608개 항목)
  - `package.json`: `claudeCode.claudeProcessWrapper` 설정 설명의 폴더 신뢰 폴백 안내 반영 (총 158건 치환, 미번역 0건)
  - `extension.js`: 환경 변수 잔존 로그아웃 안내, 폴더 신뢰 확인 실패 상세 · 프로세스 래퍼 · 비신뢰 시 세션 미시작 통합 안내, 초기화 훅 미집계 시간 템플릿 확장 7건 반영
  - `webview/index.js`: 세션 태그 다이얼로그(`/tags`) 전체 UI, 붙여넣기 첨부(`Pasted text`, `Attached Pasted text`, `Attached ${0}`), 프롬프트 · 붙여넣기 길이 초과 개편 문구, 첨부 미복원 · 미전송 · 계정 전환 사본 안내 개편 문구, 에이전트 실패 툴팁, 세션 내 검색 범위 안내, 요청 이동 힌트 · 요청 접근성 접두사 33건 추가 및 기존 `Searching…`을 `webview.any`로 승격

### 변경
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.3`으로, `meta.sourceVersion`을 `2.1.341`로 갱신

## [1.1.2] - 2026-12-09

### 추가
- 공식 `anthropic.claude-code` **v2.1.340** 기준 신규 · 변경 미번역 문구 315건 반영 (`data/translations.json` 3,252개 → 3,567개 항목)
  - `package.json`: 세션 기록 · 세션 목록 컨텍스트 메뉴 · 프롬프트 이동 · 링크 명령어 27건 및 개편된 설정 설명 2건 반영 (총 158건 치환, 미번역 0건)
  - `extension.js`: 음성 통화 상태 표시줄 · QuickPick · 오류 안내, 세션 삭제 확인 대화 상자, 폴더 신뢰 안내, Diff 탭 제목, 닫힌 탭 다시 열기 안내 등 96건 반영
  - `webview/index.js`: 음성 통화 UI · 상태, 작업 제안 카드, 자동 모드 안내, 새 디자인 배너 · 메뉴 설명, 세션 내 찾기, 터미널 읽기 권한, MCP 입력 요청, 대기 메시지 · 되감기 · 로그인 안내 및 마일스톤 완료 문구 등 190건 추가 및 기존 `strict` 전용 12건 `any` 승격

### 변경
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.2`로, `meta.sourceVersion`을 `2.1.340`으로 갱신

### 수정
- **`extension.js` 로딩 실패 HTML 스니펫 매칭 복구**: v2.1.340 번들에서 아포스트로피가 `\u2019` 리터럴로 이스케이프된 HTML 스니펫 2건이 누락되지 않도록 `htmlSnippets` 치환 시 비-ASCII 유니코드 이스케이프 폴백 매칭 추가 (9건 전체 치환 복구)
- **`showQuickPick` 문자열 배열 비교식 쌍 치환 지원**: `findPairedComparisons`가 객체 `{ label }` 배열뿐 아니라 문자열 배열 인자(`showQuickPick(["End call", ...])`)와 반환값 비교식(`o === "End call"`)도 쌍으로 치환하도록 보강

## [1.1.1] - 2026-12-07

### 추가
- 공식 `anthropic.claude-code` **v2.1.337** 기준 신규 미번역 문구 15건 반영 (`data/translations.json` 3,237개 → 3,252개 항목)
  - `package.json`: 세션 보기 제목 표시줄 신규 명령어 2건(`New Session`, `New Group`) 반영 (미번역 0건)
  - `extension.js`: 외부 링크 명령·프롬프트 검토 안내 템플릿 2건 반영
  - `webview/index.js`: 활성 세션 필터 레이블(`Active · ${0}`), 코드 리뷰 헤더 및 결과 요약(`Code review`, `Code review found no issues.`, `with no severity`, `, most severe first`), Glob/Grep 권한 입력 레이블(`pattern: `, `path: `), 프로젝트 사용 중 미전송 안내 2건, 대기 요청 안내 2건 반영

### 변경
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.1`로, `meta.sourceVersion`을 `2.1.337`로 갱신

## [1.1.0] - 2026-12-04

### 추가
- 공식 `anthropic.claude-code` **v2.1.336** 기준 미번역 문구 261건 전수 반영 (`data/translations.json` 2,976개 → 3,237개 항목)
  - `package.json`: 신규 명령어 3건(`Mark Session as Unread`, `Rename Session Tab`, `Add Session Tab to Group`), 개편된 설정 설명 13건, 둘러보기 단계 설명 3건 반영 (미번역 0건)
  - `extension.js`: 상태 표시줄 · 알림 · 세션 분기 · diff 변경 요약 · 음성 받아쓰기 안내 30건 반영
  - `webview/index.js`: 누락 항목(`Restart Claude`, `${0} hook`) 및 v2.1.336 신규 UI 문구 212건 반영
- `CHANGELOG.md` 추가 및 VSIX 패키지 Changelog 애셋 포함

### 변경
- `walkthrough` (`step1.md`~`step4.md`) 번역을 v2.1.336 원본 구조에 맞춰 간결하게 동기화 (`package.json` 단계 설명과의 중복 제거)
- `PATCHER_VERSION` 및 `meta.dictVersion`을 `1.1.0`으로 갱신

### 수정
- **명령 팔레트 한국어 검색 불가 수정**: `package.nls.json`의 명령어(`Claude Code 한국어: 패치 적용`, `원본으로 되돌리기`, `패치 상태 확인`, `미번역 문구 추출`)와 설정 항목 기본값을 한국어로 통일해, 확장 설치·업데이트 직후(창 재로드 전)나 영어 UI IDE에서도 명령 팔레트에서 한국어로 바로 검색되도록 수정
- **웹뷰 슬래시 명령어 런타임 번역 보강**: `UI_PROP_KEYS`에 `menuDescription`을 추가하고, `registerActions`로 등록되는 CLI 슬래시 명령어(`description`, `menuDescription`)에도 런타임 번역 헬퍼(`__CCKO_TR`)가 주입되도록 수정

## [1.0.1] - 2026-12-04

### 추가
- `v*` 태그 push 시 구문·사전 무결성 검사, VSIX 빌드, Open VSX 배포, GitHub Release 생성을 자동 수행하는 GitHub Actions 워크플로우(`.github/workflows/release.yml`) 추가

### 변경
- Open VSX 등록 완료에 맞춰 `README.md`의 수동 설치 및 사용 방법 섹션 정리

## [1.0.0] - 2026-12-03

### 추가
- 공식 `anthropic.claude-code` **v2.1.335** 대상 로컬 한국어 UI 패치 확장 및 독립 CLI 초판 출시 (2,976개 번역 항목)
- Acorn AST 기반 안전 치환(`package.json`, `extension.js`, `webview/index.js`, `resources/walkthrough/*.md`), 치환 후 구문 재파싱 검증, SHA-256 원본 백업 및 원클릭 복구 지원
- IDE 시작 시 · `anthropic.claude-code` 업데이트 감지 시(`vscode.extensions.onDidChange`) 자동 재적용 및 macOS 선택적 `LaunchAgent` 스크립트 제공
