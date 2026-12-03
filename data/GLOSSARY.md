# Claude Code VS Code 확장 한국어 번역 용어집 · 가이드

## 1. 절대 규칙 (검증기 강제)
1. **플레이스홀더 보존**: `${0}`, `${1}`, `${2}` 등의 개수와 번호 집합을 원문과 100% 일치시킨다. 한국어 어순에 맞게 위치만 자유롭게 옮길 수 있다.
2. **코드 · 설정 키 · 경로 · 슬래시 커맨드 원문 유지**:
   - 백틱 안의 코드(`` `claude` ``, `` `.gitignore` ``, `` `env` ``, `` `#claudeCode.useTerminal#` ``), 설정 경로(`~/.claude/settings.json`, `.claude/settings.local.json`, `CLAUDE.md`, `.mcp.json`), 슬래시 커맨드(`/resume`, `/compact`, `/btw`, `/fork`, `/plugin`, `/remote-control`, `/skills`, `/workflows`, `/chrome`, `/feedback`, `/bug`, `/loop`)는 번역하지 않는다.
   - 마크다운 링크 `[텍스트](URL)`에서 URL은 절대 건드리지 않고 표시 텍스트만 자연스럽게 번역한다.
   - 단축키 표기(`Ctrl+Enter`, `Cmd+Escape`, `Alt+Y`, `Shift+Tab`, `Esc`, `Enter`, `Tab`)는 원문 유지.
3. **앞뒤 공백 · 구두점 보존**: 원문 앞뒤 공백(예: `"Read "`, `" · "`), 끝의 `…` / `...` / `:` 는 원문 그대로 유지한다.
4. **번역 제외 판별 (중요!)**:
   - 청크 안에 혹시라도 **AI 모델에게 보내는 시스템 프롬프트/도구 지시문**, **내부 디버그 로그**, **코드/CSS/정규식 조각**, **고유명사/모델명/제품명 그대로 써야 하는 항목**이 섞여 있으면 번역하지 않고 `null`로 표시하거나(제외), 제품명 등 유지가 맞는 경우 원문 그대로 둔다.
   - `extension`이나 `webview`의 `any` 버킷에 섞인 내부 에러·프로토콜 문자열은 번역하지 말고 `null`을 준다.
5. **이모지 금지**, **일본어/한자 금지**, **빈 문자열 금지**.

## 2. 문체
- **완전한 문장 (안내 · 설명 · 오류 · 알림 · 확인창)**: 합니다체 (`~합니다`, `~됩니다`, `~할 수 없습니다`, `~하시겠습니까?`, `~하십시오` / `~해 보세요`).
- **메뉴 · 버튼 · 탭 · 명령어 팔레트 · 체크박스 · 툴팁**: 짧은 명사구 또는 `~하기` / `~보기` / `~열기` 형태(어미 생략).
  - 예: `Claude Code: New Session` → `Claude Code: 새 세션`
  - 예: `Claude Code: Open in New Tab` → `Claude Code: 새 탭에서 열기`
  - 예: `Claude Code: Accept Proposed Changes` → `Claude Code: 제안된 변경 사항 수락`
  - 예: `Accept edits` → `편집 자동 수락`
  - 예: `Bypass permissions` → `권한 건너뛰기`
  - 예: `Plan mode` / `Plan` → `계획 모드` / `계획`
  - 예: `Auto mode` / `Auto` → `자동 모드` / `자동`
  - 예: `Manual mode` / `manual mode` → `수동 모드`

## 3. 번역하지 않는 고유명사 · 기술 용어
Claude, Claude Code, Claude Design, Anthropic, VS Code, IDE, MCP, Model Context Protocol, Git, GitHub, Bash, PowerShell, Chrome, Remote Control(문맥상 "원격 제어" 또는 "Remote Control" 일관 유지 — 아래 용어집 따름), Artifact(아티팩트), JSON, YAML, HTML, CSS, URL, HTTPS, API, CLI, PATH, OAuth, SSO, API key(API 키), CRLF, UTF-8, macOS, Windows, Linux, WSL, Sonnet, Opus, Haiku.

## 4. 핵심 용어 통일
- session → 세션 (`New session` 새 세션, `Session history` 세션 기록, `Resume session` 세션 이어하기, `Export session` 세션 내보내기, `Clear session` 세션 지우기)
- conversation → 대화
- tab → 탭 / side bar, sidebar → 사이드바 / editor → 편집기 / terminal → 터미널 / panel → 패널 / diff → Diff(또는 변경 비교)
- hunk / change → 변경 사항
- proposed changes → 제안된 변경 사항
- accept → 수락 / reject → 거부 / allow → 허용 / deny → 거부 / dismiss → 닫기 / cancel → 취소 / confirm → 확인 / retry → 재시도 / continue → 계속 / stop → 중지
- permission → 권한 / permission mode → 권한 모드 / permission rules → 권한 규칙
- bypass permissions → 권한 건너뛰기
- accept edits → 편집 자동 수락
- plan mode → 계획 모드
- auto mode → 자동 모드
- manual mode → 수동 모드
- focus view → 집중 보기
- new look → 새 디자인
- thinking / extended thinking → 사고(확장 사고)
- effort → 추론 강도(또는 노력 수준 — `Effort`는 "추론 강도"로 통일)
- fast mode → 빠른 모드
- rewind → 되감기
- fork → 분기
- bookmark → 북마크
- archive / unarchive → 보관 / 보관 해제
- group → 그룹
- workspace → 작업 영역 / folder → 폴더 / repository → 저장소 / file → 파일 / selection → 선택 영역
- @-mention → @-멘션
- slash command → 슬래시 명령어
- hook → 훅 / plugin → 플러그인 / skill → 스킬 / agent → 에이전트 / subagent → 하위 에이전트 / workflow → 워크플로우 / memory → 메모리 / instructions → 지침 / sandbox → 샌드박스 / output style → 출력 스타일
- remote control → 원격 제어
- usage / credits → 사용량 / 크레딧
- sign in / sign out / logout → 로그인 / 로그아웃
- trust / untrusted → 신뢰 / 신뢰할 수 없는
- settings / configuration → 설정
- reload window → 창 다시 로드
- logs → 로그
- walkthrough → 둘러보기
