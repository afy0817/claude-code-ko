# Claude Code 한국어 패치 (Unofficial Korean Language Patch)

설치된 공식 Anthropic Claude Code 확장(`anthropic.claude-code`)의 VS Code 메뉴, 설정, 둘러보기, 알림(QuickPick · InputBox · 상태 표시줄), 웹뷰 UI(메뉴 · 권한 모드 · 설정 패널 · 버튼 · 안내 · 오류 문구)를 로컬에서 한국어로 패치하고, 확장이 업데이트될 때 자동으로 재적용하는 비공식 확장 및 CLI 도구입니다.

> **비공식 도구 안내 (Unofficial Notice)**
> 이 확장은 Anthropic과 무관한 비공식 프로젝트이며, Anthropic의 코드나 바이너리를 포함하거나 재배포하지 않습니다. 사용자가 직접 설치한 로컬 `anthropic.claude-code` 확장 폴더의 텍스트 파일(`package.json`, `extension.js`, `webview/index.js`, `resources/walkthrough/*.md`)만 백업 후 AST 기반으로 안전하게 치환합니다. 네이티브 바이너리(`claude`)는 건드리지 않으며, 언제든지 1초 만에 원본으로 복구할 수 있습니다.

---

## 미번역 문구 · 오역 제보

Claude Code가 업데이트되면서 새로 추가된 영문 메뉴나 미번역 문구, 어색한 번역을 발견하셨다면 아래 GitHub 이슈에 남겨주세요.

- [미번역 · 오역 제보하기 (GitHub Issues)](https://github.com/afy0817/claude-code-ko/issues/new?template=untranslated.md)
- [전체 이슈 목록 보기](https://github.com/afy0817/claude-code-ko/issues)

명령 팔레트(`Cmd+Shift+P` / `Ctrl+Shift+P`)에서 **`Claude Code 한국어: 미번역 문구 추출`** 을 실행하면 현재 설치된 Claude Code 버전에서 번역되지 않은 문구가 JSON으로 열립니다. 그 내용을 그대로 이슈에 붙여넣어 주시면 빠르게 반영할 수 있습니다.

---

## 주요 기능

- **전체 UI 한국어화**
  - VS Code 명령 팔레트, 우클릭 컨텍스트 메뉴, 설정 화면 설명, 사이드바 뷰, 둘러보기(`package.nls.json` + `package.nls.ko.json` + `walkthrough/*.md`)
  - Claude Code 웹뷰 패널 내부 메뉴, 권한 모드, 설정 UI, 도구 승인 카드, 버튼, 안내 및 오류 문구(`webview/index.js`)
  - 확장 호스트 알림, 확인 대화상자, QuickPick, InputBox, 상태 표시줄 메시지, 로딩 실패 안내(`extension.js`)
  - CLI에서 동적으로 전달되는 표준 슬래시 명령어 설명 런타임 매핑
- **AST 기반 안전 치환 (`acorn`)**
  - 단순 정규식 치환이 아닌 JavaScript AST 파싱으로 UI 표시 문맥과 안전 문장만 선별 치환합니다.
  - 조건식 비교(`===`), 내부 식별자, 코드 로직, AI 모델 지시문은 건드리지 않으며, 알림 버튼 반환값 비교(`=== "Open"` 등)는 쌍으로 안전하게 처리합니다.
  - 치환 직후 패치 결과를 다시 AST 파싱해 구문 오류 0건을 검증한 뒤에만 파일을 기록합니다.
- **업데이트 자동 재적용 (macOS · Windows · Linux)**
  - 확장이 설치되어 있으면 IDE 시작 시와 `anthropic.claude-code` 업데이트 감지 시(`vscode.extensions.onDidChange`) 자동으로 새 버전에 패치를 재적용하고 창 다시 로드 알림을 띄웁니다.
  - macOS에서는 선택적으로 `LaunchAgent`(`WatchPaths`)를 붙여 IDE가 꺼져 있을 때 업데이트되어도 즉시 패치할 수 있습니다.
- **완벽한 백업과 원클릭 복구**
  - 최초 패치 시 원본 파일과 SHA-256 해시를 자동 백업합니다.
  - 명령 팔레트에서 `Claude Code 한국어: 원본으로 되돌리기` 또는 CLI `revert`로 언제든 바이트 단위로 동일하게 복구합니다.

---

## 설치 및 사용 방법

### 1. VS Code / Antigravity IDE / Cursor 확장으로 설치 (macOS · Windows · Linux 공용)

- **Open VSX**에서 `afy0817.claude-code-ko`를 검색해 설치하거나,
- 빌드된 `.vsix` 파일로 직접 설치합니다.

```bash
# Antigravity IDE
antigravity-ide --install-extension dist/afy0817.claude-code-ko-1.0.0.vsix

# VS Code (Windows PowerShell / macOS / Linux)
code --install-extension dist/afy0817.claude-code-ko-1.0.0.vsix
```

설치 후 최초 1회 확인 알림에서 **적용 및 자동 재적용 허용**을 누르면 바로 패치되며, **창 다시 로드**를 누르면 한국어 UI가 반영됩니다.

### 2. 명령 팔레트 커맨드

- `Claude Code 한국어: 패치 적용` — 현재 설치된 Claude Code 확장에 한국어 패치를 즉시 적용
- `Claude Code 한국어: 원본으로 되돌리기` — 백업된 원본 파일로 복구
- `Claude Code 한국어: 패치 상태 확인` — 패치 여부, 치환 건수, 백업 경로 확인
- `Claude Code 한국어: 미번역 문구 추출` — Claude Code 업데이트 후 새로 추가되거나 바뀐 영어 UI 문구를 JSON으로 추출

### 3. CLI로 직접 실행 (macOS · Windows · Linux)

```bash
node core/cli.js apply     # 패치 적용
node core/cli.js status    # 상태 확인
node core/cli.js revert    # 원본 복구
node core/cli.js extract   # 미번역 문구 추출
```

### 4. macOS 자동 감시 훅 (`LaunchAgent`)

```bash
bash scripts/install-launchagent.sh            # 설치
bash scripts/install-launchagent.sh uninstall  # 해제
```

---

## English Summary

This unofficial extension applies a local Korean UI translation patch to the installed `anthropic.claude-code` extension using Acorn AST parsing, backs up original files with SHA-256 verification, and automatically reapplies the patch whenever `anthropic.claude-code` updates. No proprietary Anthropic code or binaries are bundled. Run **Claude Code Korean: Revert to Original** at any time to restore the exact original files.

Found untranslated strings or translation issues after a Claude Code update? Please report them on [GitHub Issues](https://github.com/afy0817/claude-code-ko/issues/new?template=untranslated.md).

## License

MIT
