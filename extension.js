"use strict";

const path = require("node:path");
const vscode = require("vscode");
const {
  findClaudeCodeExtensions,
  applyPatch,
  revertPatch,
  getStatus,
  readMarker,
  extractUntranslatedForExtension,
} = require("./core/patch-manager");

const CONSENT_KEY = "claudeCodeKo.consentGranted";
const DICT_PATH = path.join(__dirname, "data", "translations.json");

function getBackupRoot(context) {
  return path.join(context.globalStorageUri.fsPath, "backups");
}

function resolveTargets(context) {
  const extraExtDirs = [];
  const loaded = vscode.extensions.getExtension("anthropic.claude-code");
  if (loaded?.extensionPath) {
    extraExtDirs.push(loaded.extensionPath);
  }
  const extraRoots = [path.dirname(context.extensionPath)];
  if (loaded?.extensionPath) {
    extraRoots.push(path.dirname(loaded.extensionPath));
  }
  return findClaudeCodeExtensions({ extraExtDirs, extraRoots });
}

function shouldForceDefaultKo() {
  const cfg = vscode.workspace.getConfiguration("claudeCodeKo");
  const forceInEnglishIde = cfg.get("forceKoreanMenusInEnglishIde", true);
  const isKoreanIde = (vscode.env.language || "").toLowerCase().startsWith("ko");
  return !isKoreanIde && forceInEnglishIde;
}

async function promptReload(message) {
  const choice = await vscode.window.showInformationMessage(message, "창 다시 로드", "나중에");
  if (choice === "창 다시 로드") {
    await vscode.commands.executeCommand("workbench.action.reloadWindow");
  }
}

async function runApply(context, { interactive = false, force = false } = {}) {
  const targets = resolveTargets(context);
  if (targets.length === 0) {
    if (interactive) {
      vscode.window.showWarningMessage(
        "설치된 Anthropic Claude Code 확장(anthropic.claude-code)을 찾지 못했습니다.",
      );
    }
    return;
  }

  const backupRoot = getBackupRoot(context);
  const forceDefaultKo = shouldForceDefaultKo();
  const newlyPatched = [];
  const alreadyPatched = [];

  for (const t of targets) {
    try {
      const res = applyPatch(t.dir, {
        dictPath: DICT_PATH,
        backupRoot,
        forceDefaultKo,
        force,
      });
      if (res.status === "patched") newlyPatched.push(res);
      else alreadyPatched.push(res);
    } catch (err) {
      vscode.window.showErrorMessage(
        `Claude Code 한국어 패치 실패 (v${t.version}): ${err.message || err}`,
      );
      return;
    }
  }

  if (newlyPatched.length > 0) {
    const versions = [...new Set(newlyPatched.map((r) => `v${r.version}`))].join(", ");
    const totalCount = newlyPatched.reduce(
      (acc, cur) =>
        acc +
        cur.stats.packageJson.replaced +
        cur.stats.extensionJs.totalReplacements +
        cur.stats.webviewJs.totalReplacements,
      0,
    );
    await promptReload(
      `Claude Code ${versions} 한국어 패치를 적용했습니다(총 ${totalCount}곳 치환). 창을 다시 로드해야 반영됩니다.`,
    );
  } else if (interactive && alreadyPatched.length > 0) {
    const versions = [...new Set(alreadyPatched.map((r) => `v${r.version}`))].join(", ");
    vscode.window.showInformationMessage(`Claude Code ${versions}은(는) 이미 최신 한국어 사전으로 패치되어 있습니다.`);
  }
}

async function runRevert(context) {
  const targets = resolveTargets(context);
  if (targets.length === 0) {
    vscode.window.showWarningMessage("설치된 Anthropic Claude Code 확장을 찾지 못했습니다.");
    return;
  }

  const backupRoot = getBackupRoot(context);
  const reverted = [];

  for (const t of targets) {
    try {
      const res = revertPatch(t.dir, { backupRoot });
      if (res.status === "reverted") reverted.push(res);
    } catch (err) {
      vscode.window.showErrorMessage(`원본 복구 실패 (v${t.version}): ${err.message || err}`);
      return;
    }
  }

  if (reverted.length > 0) {
    const versions = [...new Set(reverted.map((r) => `v${r.version}`))].join(", ");
    await promptReload(`Claude Code ${versions}을(를) 원본으로 복구했습니다. 창을 다시 로드해야 반영됩니다.`);
  } else {
    vscode.window.showInformationMessage("복구할 백업이 없거나 이미 원본 상태입니다.");
  }
}

async function runStatus(context) {
  const targets = resolveTargets(context);
  if (targets.length === 0) {
    vscode.window.showInformationMessage("설치된 Anthropic Claude Code 확장이 없습니다.");
    return;
  }

  const lines = targets.map((t) => {
    const st = getStatus(t.dir);
    if (!st.patched) return `v${st.version}: 원본 (${st.extDir})`;
    const s = st.marker.stats || {};
    const total =
      (s.packageJson?.replaced || 0) +
      (s.extensionJs?.totalReplacements || 0) +
      (s.webviewJs?.totalReplacements || 0);
    return `v${st.version}: 한국어 패치됨 (${total}곳 치환, ${st.marker.patchedAt})`;
  });

  const action = await vscode.window.showInformationMessage(
    lines.join(" | "),
    "지금 다시 적용",
    "원본으로 되돌리기",
  );
  if (action === "지금 다시 적용") {
    await runApply(context, { interactive: true, force: true });
  } else if (action === "원본으로 되돌리기") {
    await runRevert(context);
  }
}

async function runExtract(context) {
  const targets = resolveTargets(context);
  if (targets.length === 0) {
    vscode.window.showWarningMessage("설치된 Anthropic Claude Code 확장을 찾지 못했습니다.");
    return;
  }

  const report = extractUntranslatedForExtension(targets[0].dir, { dictPath: DICT_PATH });
  const doc = await vscode.workspace.openTextDocument({
    language: "json",
    content: JSON.stringify(report, null, 2),
  });
  await vscode.window.showTextDocument(doc, { preview: false });
}

async function maybeAutoApply(context) {
  const cfg = vscode.workspace.getConfiguration("claudeCodeKo");
  if (!cfg.get("autoApply", true)) return;

  const targets = resolveTargets(context);
  if (targets.length === 0) return;

  const alreadyHasAnyPatch = targets.some((t) => readMarker(t.dir) !== null);
  let consented = context.globalState.get(CONSENT_KEY, false) || alreadyHasAnyPatch;

  if (!consented) {
    const pick = await vscode.window.showInformationMessage(
      "설치된 Anthropic Claude Code 확장에 로컬 한국어 UI 패치를 적용하시겠습니까? (원본 파일은 자동 백업되며 언제든 복구할 수 있습니다.)",
      "적용 및 자동 재적용 허용",
      "나중에",
    );
    if (pick !== "적용 및 자동 재적용 허용") return;
    await context.globalState.update(CONSENT_KEY, true);
    consented = true;
  }

  if (consented) {
    await runApply(context, { interactive: false, force: false });
  }
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand("claudeCodeKo.apply", async () => {
      await context.globalState.update(CONSENT_KEY, true);
      await runApply(context, { interactive: true, force: true });
    }),
    vscode.commands.registerCommand("claudeCodeKo.revert", () => runRevert(context)),
    vscode.commands.registerCommand("claudeCodeKo.status", () => runStatus(context)),
    vscode.commands.registerCommand("claudeCodeKo.extractUntranslated", () => runExtract(context)),
  );

  // Reapply automatically when Anthropic Claude Code is installed or updated
  let debounceTimer = null;
  context.subscriptions.push(
    vscode.extensions.onDidChange(() => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        maybeAutoApply(context).catch(() => {});
      }, 1500);
    }),
  );

  // Check shortly after IDE startup
  const startupTimer = setTimeout(() => {
    maybeAutoApply(context).catch(() => {});
  }, 1500);
  context.subscriptions.push({
    dispose: () => {
      clearTimeout(startupTimer);
      if (debounceTimer) clearTimeout(debounceTimer);
    },
  });
}

function deactivate() {}

module.exports = { activate, deactivate };
