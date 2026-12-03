#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const WORK_DIR = path.join(ROOT, "work");
const OUT_DIR = path.join(WORK_DIR, "out");
const DEST = path.join(ROOT, "data", "translations.json");

const WALKTHROUGH_KO = {
  "step1.md": `![Claude Code 시작하기](welcome.png)

**Claude Code는 VS Code 안에서 바로 코드를 작성, 편집, 이해할 수 있도록 돕습니다.**

Claude는 파일을 읽고, 코드를 수정하고, 터미널 명령을 실행하며, 복잡한 코드베이스를 탐색할 수 있습니다. 맥락을 이해하고 든든한 동료처럼 함께 작업합니다.

터미널 환경을 선호하시나요? 명령 팔레트에서 **Claude Code: 터미널에서 열기**를 실행하거나 설정에서 기본값으로 켤 수 있습니다.
`,
  "step2.md": `![Claude Code 열기](click.png)

**편집기 오른쪽 상단의 주황색 Claude 아이콘을 클릭하세요.**
`,
  "step3.md": `![Claude와 대화하기](chat.png)

**질문하거나 변경을 요청하고, 코드 이해에 도움을 받아 보세요.**

메시지 입력란에 내용을 적고 Enter를 누르세요. Claude는 다음과 같은 작업을 도울 수 있습니다.

- 코드 동작 설명
- 버그 및 오류 수정
- 새 기능 작성
- 기존 코드 리팩터링
- 터미널 명령 실행

**@**를 사용해 특정 파일이나 폴더를 컨텍스트로 멘션할 수 있습니다. 편집기에서 코드를 선택한 상태로 Claude에게 질문할 수도 있습니다.
`,
  "step4.md": `![세션 관리](past.png)

**언제든지 세션 기록을 탐색하고 새 세션을 시작할 수 있습니다.**

세션은 자동으로 저장됩니다. 상단의 **세션 기록** 버튼을 클릭하거나 **/resume**을 입력해 이전 세션을 살펴보고 이어서 작업하세요.

새로 시작하려면 **새 세션** 버튼을 클릭하세요. 설정(\`claudeCode.enableNewConversationShortcut\`)에서 **Ctrl+N** / **Cmd+N** 단축키를 켤 수도 있습니다.
`,
};

const EXTENSION_HTML_SNIPPETS = {
  "<h1>Claude Code couldn’t load</h1>": "<h1>Claude Code를 불러올 수 없습니다</h1>",
  "<p>This panel couldn’t start, so there’s nothing to show here. Your conversations are saved and aren’t affected.</p>":
    "<p>이 패널을 시작하지 못해 표시할 내용이 없습니다. 대화 기록은 안전하게 저장되어 있으며 영향을 받지 않습니다.</p>",
  "<p>Try these in order:</p>": "<p>다음 순서대로 시도해 보세요:</p>",
  "<li>Reload the window.</li>": "<li>창을 다시 로드합니다.</li>",
  "<li>Update the editor to its latest version, then restart it.</li>":
    "<li>편집기를 최신 버전으로 업데이트한 뒤 다시 시작합니다.</li>",
  "<li>Uninstall Claude Code in the Extensions view, restart the editor, then install it again.</li>":
    "<li>확장 보기에서 Claude Code를 제거하고 편집기를 다시 시작한 뒤 다시 설치합니다.</li>",
  "<li>Install the previous version of Claude Code from the Extensions view.</li>":
    "<li>확장 보기에서 Claude Code의 이전 버전을 설치합니다.</li>",
  '<button type="button" data-action="reload_window">Reload window</button>':
    '<button type="button" data-action="reload_window">창 다시 로드</button>',
  '<button type="button" data-action="show_logs">Show logs</button>':
    '<button type="button" data-action="show_logs">로그 보기</button>',
};

// Runtime fallback translations for built-in CLI slash command descriptions sent dynamically by the claude binary
const RUNTIME_SLASH_KO = {
  "Add a new working directory": "새 작업 디렉토리 추가",
  "Manage agent configurations": "에이전트 설정 관리",
  "Submit feedback about Claude Code": "Claude Code 피드백 보내기",
  "Clear conversation history and free up context": "대화 기록을 지우고 컨텍스트 비우기",
  "Clear conversation history": "대화 기록 지우기",
  "Clear conversation history but keep a summary in context. Optional: /compact [instructions for summarization]":
    "대화 기록을 지우고 요약만 컨텍스트에 남깁니다. 선택 사항: /compact [요약 지침]",
  "Open config panel": "설정 패널 열기",
  "Visualize current context usage as a colored grid": "현재 컨텍스트 사용량을 색상 그리드로 시각화",
  "Show the total cost and duration of the current session": "현재 세션의 총 비용과 소요 시간 보기",
  "Diagnose and verify your Claude Code installation and settings": "Claude Code 설치 상태와 설정 진단 및 확인",
  "Export the current conversation to a file or clipboard": "현재 대화를 파일이나 클립보드로 내보내기",
  "Show help and available commands": "도움말 및 사용 가능한 명령어 보기",
  "Manage hook configurations for tool events": "도구 이벤트용 훅 설정 관리",
  "Manage IDE integrations and show status": "IDE 연동 관리 및 상태 보기",
  "Initialize a new CLAUDE.md file with codebase documentation": "코드베이스 문서가 담긴 새 CLAUDE.md 파일 초기화",
  "Set up Claude GitHub Actions for a repository": "저장소에 Claude GitHub Actions 설정",
  "Sign in with your Anthropic account": "Anthropic 계정으로 로그인",
  "Sign out from your Anthropic account": "Anthropic 계정에서 로그아웃",
  "Manage MCP servers": "MCP 서버 관리",
  "Edit Claude memory files": "Claude 메모리 파일 편집",
  "Set the AI model for Claude Code": "Claude Code의 AI 모델 설정",
  "Set the output style directly or from a selection menu": "출력 스타일을 직접 또는 메뉴에서 설정",
  "Manage allow & deny tool permission rules": "도구 허용 및 거부 권한 규칙 관리",
  "Manage Claude Code plugins": "Claude Code 플러그인 관리",
  "Get comments from a GitHub pull request": "GitHub Pull Request의 코멘트 가져오기",
  "View release notes": "릴리즈 노트 보기",
  "Resume a conversation": "이전 대화 이어하기",
  "Review a pull request": "Pull Request 리뷰하기",
  "Restore the code and/or conversation to a previous point": "코드 및 대화를 이전 시점으로 복원",
  "Complete a security review of the pending changes on the current branch":
    "현재 브랜치의 변경 사항에 대한 보안 리뷰 수행",
  "Show Claude Code status including version, model, account, API connectivity, and tool statuses":
    "버전, 모델, 계정, API 연결, 도구 등 Claude Code 상태 보기",
  "Install Shift+Enter key binding for newlines": "줄바꿈용 Shift+Enter 키 바인딩 설치",
  "List current todo items": "현재 할 일 목록 보기",
  "Upgrade to Max for higher rate limits and more Opus": "더 높은 한도와 Opus 사용을 위해 Max로 업그레이드",
  "Show plan usage limits": "요금제 사용량 한도 보기",
  "Toggle between Vim and Normal editing modes": "Vim 모드와 일반 편집 모드 전환",
  "Switch to plan mode": "계획 모드로 전환",
  "Copy last response to clipboard": "마지막 응답을 클립보드에 복사",
  "View and manage background tasks": "백그라운드 작업 보기 및 관리",
  "List available skills": "사용 가능한 스킬 목록 보기",
};

const manifest = JSON.parse(fs.readFileSync(path.join(WORK_DIR, "manifest.json"), "utf8"));
const mergedOut = {};

const outFiles = fs
  .readdirSync(OUT_DIR)
  .filter((f) => /^chunk_\d+\.json$/.test(f))
  .sort();

for (const f of outFiles) {
  const obj = JSON.parse(fs.readFileSync(path.join(OUT_DIR, f), "utf8"));
  Object.assign(mergedOut, obj);
}

const packageJson = {};
const extensionStrict = {};
const extensionAny = {};
const webviewStrict = {};
const webviewAny = {};

let missing = 0;
let skipped = 0;
let keptSame = 0;
let translated = 0;

function extractPlaceholders(str) {
  const out = [];
  const re = /\$\{(\d+)\}/g;
  let m;
  while ((m = re.exec(str)) !== null) out.push(Number(m[1]));
  return out.sort((a, b) => a - b);
}

for (const item of manifest) {
  if (!Object.prototype.hasOwnProperty.call(mergedOut, item.id)) {
    missing++;
    console.error(`누락된 ID: ${item.id} (${item.en})`);
    continue;
  }
  const ko = mergedOut[item.id];
  if (ko === null) {
    skipped++;
    continue;
  }
  if (typeof ko !== "string" || ko.trim().length === 0) {
    missing++;
    console.error(`빈 번역: ${item.id}`);
    continue;
  }
  // Placeholder verification
  const sp = extractPlaceholders(item.en);
  const dp = extractPlaceholders(ko);
  if (sp.length !== dp.length || sp.some((v, i) => v !== dp[i])) {
    throw new Error(`플레이스홀더 불일치 (${item.id}): "${item.en}" -> "${ko}"`);
  }

  if (ko === item.en && item.target !== "packageJson") {
    keptSame++;
    continue;
  }

  translated++;
  if (item.target === "packageJson") {
    packageJson[item.en] = ko;
  } else if (item.target === "extension") {
    if (item.bucket === "any") extensionAny[item.en] = ko;
    else extensionStrict[item.en] = ko;
  } else if (item.target === "webview") {
    if (item.bucket === "any") webviewAny[item.en] = ko;
    else webviewStrict[item.en] = ko;
  }
}

if (missing > 0) {
  throw new Error(`누락 또는 빈 번역이 ${missing}건 있습니다.`);
}

// Safety guard: never allow 1-word generic tokens inside `any` buckets
for (const [label, bucket] of [
  ["extension.any", extensionAny],
  ["webview.any", webviewAny],
]) {
  for (const k of Object.keys(bucket)) {
    const wc = k.trim().split(/\s+/).length;
    if (wc < 2 && !/[.!?…]$/.test(k.trim())) {
      const targetStrict = label === "extension.any" ? extensionStrict : webviewStrict;
      if (!Object.prototype.hasOwnProperty.call(targetStrict, k)) {
        targetStrict[k] = bucket[k];
      }
      delete bucket[k];
    }
  }
}

const EXTRA_EXTENSION_STRICT = {
  "Open ${0} in your browser? Claude may have chosen this address.":
    "${0}을(를) 브라우저에서 여시겠습니까? Claude가 선택한 주소일 수 있습니다.",
  Cancel: "취소",
  "Claude Code Execution": "Claude Code 실행",
  "Choose whether to execute the code": "코드를 실행할지 선택하십시오",
  "Run the code in the notebook": "노트북에서 코드 실행",
  "Do not execute the code": "코드를 실행하지 않음",
};

const finalDict = {
  meta: {
    sourceVersion: "2.1.335",
    dictVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
  },
  packageJson,
  walkthrough: WALKTHROUGH_KO,
  extension: {
    strict: { ...extensionStrict, ...EXTRA_EXTENSION_STRICT },
    any: extensionAny,
    htmlSnippets: EXTENSION_HTML_SNIPPETS,
  },
  webview: {
    strict: webviewStrict,
    any: webviewAny,
  },
  runtimeSlash: RUNTIME_SLASH_KO,
};

fs.writeFileSync(DEST, JSON.stringify(finalDict, null, 2), "utf8");

console.log("=== MERGE COMPLETE ===");
console.log("Output:", DEST);
console.log({
  manifestTotal: manifest.length,
  translated,
  skipped,
  keptSame,
  packageJson: Object.keys(packageJson).length,
  walkthrough: Object.keys(WALKTHROUGH_KO).length,
  extensionStrict: Object.keys(extensionStrict).length,
  extensionAny: Object.keys(extensionAny).length,
  extensionHtml: Object.keys(EXTENSION_HTML_SNIPPETS).length,
  webviewStrict: Object.keys(webviewStrict).length,
  webviewAny: Object.keys(webviewAny).length,
  runtimeSlash: Object.keys(RUNTIME_SLASH_KO).length,
});
