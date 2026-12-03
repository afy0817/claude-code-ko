#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const {
  findClaudeCodeExtensions,
  applyPatch,
  revertPatch,
  getStatus,
  extractUntranslatedForExtension,
} = require("./patch-manager");

function parseArgs(argv) {
  const args = { cmd: "status", targetDir: null, force: false, forceDefaultKo: false, outFile: null, quiet: false };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--force" || a === "-f") args.force = true;
    else if (a === "--force-default-ko") args.forceDefaultKo = true;
    else if (a === "--quiet" || a === "-q") args.quiet = true;
    else if (a === "--target" && argv[i + 1]) args.targetDir = argv[++i];
    else if (a === "--out" && argv[i + 1]) args.outFile = argv[++i];
    else positional.push(a);
  }
  if (positional[0]) args.cmd = positional[0];
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const targets = args.targetDir
    ? [{ dir: path.resolve(args.targetDir), version: "custom" }]
    : findClaudeCodeExtensions();

  if (targets.length === 0) {
    if (!args.quiet) console.error("설치된 Anthropic Claude Code 확장을 찾지 못했습니다.");
    process.exit(args.quiet ? 0 : 1);
  }

  for (const t of targets) {
    if (args.cmd === "apply") {
      const res = applyPatch(t.dir, {
        force: args.force,
        forceDefaultKo: args.forceDefaultKo,
      });
      if (!args.quiet) {
        if (res.status === "already-patched") {
          console.log(`[유지] ${t.dir} (v${res.version}) - 이미 최신 사전으로 패치됨`);
        } else {
          console.log(
            `[적용] ${t.dir} (v${res.version}) - package.json ${res.stats.packageJson.replaced}건, extension.js ${res.stats.extensionJs.totalReplacements}건, webview/index.js ${res.stats.webviewJs.totalReplacements}건, walkthrough ${res.stats.walkthroughCount}개`,
          );
        }
      }
    } else if (args.cmd === "revert") {
      const res = revertPatch(t.dir);
      if (!args.quiet) {
        if (res.status === "reverted") {
          console.log(`[복구] ${t.dir} (v${res.version}) - 원본 파일 ${res.restoredCount}개 복원 완료`);
        } else {
          console.log(`[건너뜀] ${t.dir} - 백업이 없습니다.`);
        }
      }
    } else if (args.cmd === "status") {
      const st = getStatus(t.dir);
      console.log(
        `${st.patched ? "[패치됨]" : "[원본]  "} ${st.extDir} (v${st.version})${
          st.marker ? ` | patchedAt=${st.marker.patchedAt} | backup=${st.marker.backupDir}` : ""
        }`,
      );
    } else if (args.cmd === "extract") {
      const report = extractUntranslatedForExtension(t.dir);
      const json = JSON.stringify(report, null, 2);
      if (args.outFile) {
        fs.writeFileSync(args.outFile, json, "utf8");
        console.log(`미번역 리포트 저장: ${args.outFile}`);
      } else {
        console.log(json);
      }
      break;
    } else {
      console.error(`알 수 없는 명령: ${args.cmd} (사용 가능: apply | revert | status | extract)`);
      process.exit(1);
    }
  }
}

try {
  main();
} catch (err) {
  console.error("[claude-code-ko 오류]", err.message || err);
  process.exit(1);
}
