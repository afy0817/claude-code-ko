"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const { patchJsBundle, patchPackageJson, extractUntranslatedJs } = require("./ast-patcher");

const MARKER_FILENAME = ".claude-code-ko.json";
const PATCHER_VERSION = "1.1.10";
const DEFAULT_DICT_PATH = path.join(__dirname, "..", "data", "translations.json");

function sha256(bufOrStr) {
  return crypto.createHash("sha256").update(bufOrStr).digest("hex");
}

function getDefaultBackupRoot() {
  return path.join(os.homedir(), ".claude-code-ko", "backups");
}

function getDefaultExtensionRoots() {
  const home = os.homedir();
  return [
    path.join(home, ".antigravity-ide", "extensions"),
    path.join(home, ".vscode", "extensions"),
    path.join(home, ".vscode-insiders", "extensions"),
    path.join(home, ".cursor", "extensions"),
    path.join(home, ".windsurf", "extensions"),
    path.join(home, ".vscode-oss", "extensions"),
  ];
}

function readObsoleteSet(extRoot) {
  const obsoleteFile = path.join(extRoot, ".obsolete");
  if (!fs.existsSync(obsoleteFile)) return new Set();
  try {
    const parsed = JSON.parse(fs.readFileSync(obsoleteFile, "utf8"));
    return new Set(Object.keys(parsed).filter((k) => parsed[k] === true));
  } catch {
    return new Set();
  }
}

function compareVersionsDesc(a, b) {
  const pa = a.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pb[i] || 0) - (pa[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function isClaudeCodeExtDir(dirPath) {
  const pkgPath = path.join(dirPath, "package.json");
  if (!fs.existsSync(pkgPath)) return false;
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    return (
      pkg.name === "claude-code" &&
      typeof pkg.publisher === "string" &&
      pkg.publisher.toLowerCase() === "anthropic"
    );
  } catch {
    return false;
  }
}

function findClaudeCodeExtensions({ extraExtDirs = [], extraRoots = [] } = {}) {
  const found = new Map();

  for (const dir of extraExtDirs) {
    if (!dir || !fs.existsSync(dir)) continue;
    const resolved = path.resolve(dir);
    if (isClaudeCodeExtDir(resolved)) {
      const pkg = JSON.parse(fs.readFileSync(path.join(resolved, "package.json"), "utf8"));
      found.set(resolved, {
        dir: resolved,
        folderName: path.basename(resolved),
        root: path.dirname(resolved),
        version: pkg.version || "unknown",
      });
    }
  }

  const roots = [...new Set([...extraRoots, ...getDefaultExtensionRoots()].map((r) => path.resolve(r)))];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    const obsolete = readObsoleteSet(root);
    let entries;
    try {
      entries = fs.readdirSync(root, { withFileTypes: true });
    } catch {
      continue;
    }
    const candidates = [];
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      if (!ent.name.toLowerCase().startsWith("anthropic.claude-code-")) continue;
      if (obsolete.has(ent.name)) continue;
      const full = path.join(root, ent.name);
      if (!isClaudeCodeExtDir(full)) continue;
      const pkg = JSON.parse(fs.readFileSync(path.join(full, "package.json"), "utf8"));
      candidates.push({
        dir: full,
        folderName: ent.name,
        root,
        version: pkg.version || "0.0.0",
      });
    }
    candidates.sort((a, b) => compareVersionsDesc(a.version, b.version));
    for (const c of candidates) {
      if (!found.has(c.dir)) found.set(c.dir, c);
    }
  }

  return [...found.values()];
}

function loadDictionary(dictPath = DEFAULT_DICT_PATH) {
  const raw = fs.readFileSync(dictPath, "utf8");
  const dict = JSON.parse(raw);
  return { dict, dictHash: sha256(raw) };
}

function readMarker(extDir) {
  const markerPath = path.join(extDir, MARKER_FILENAME);
  if (!fs.existsSync(markerPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(markerPath, "utf8"));
  } catch {
    return null;
  }
}

function atomicWriteFile(filePath, content) {
  const tmpPath = `${filePath}.ccko-tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmpPath, content, "utf8");
  fs.renameSync(tmpPath, filePath);
}

function listTargetFiles(extDir) {
  const files = ["package.json", "extension.js", path.join("webview", "index.js")];
  const wtDir = path.join(extDir, "resources", "walkthrough");
  if (fs.existsSync(wtDir)) {
    for (const name of fs.readdirSync(wtDir).filter((f) => f.endsWith(".md")).sort()) {
      files.push(path.join("resources", "walkthrough", name));
    }
  }
  return files.filter((rel) => fs.existsSync(path.join(extDir, rel)));
}

function ensureBackup(extDir, backupRoot) {
  const marker = readMarker(extDir);
  if (marker?.backupDir && fs.existsSync(path.join(marker.backupDir, "manifest.json"))) {
    return marker.backupDir;
  }

  const folderName = path.basename(extDir);
  const backupDir = path.join(backupRoot, folderName);
  const manifestPath = path.join(backupDir, "manifest.json");

  if (fs.existsSync(manifestPath)) {
    return backupDir;
  }

  fs.mkdirSync(backupDir, { recursive: true });
  const files = listTargetFiles(extDir);
  const hashes = {};

  for (const rel of files) {
    const src = path.join(extDir, rel);
    const dst = path.join(backupDir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    const buf = fs.readFileSync(src);
    fs.writeFileSync(dst, buf);
    hashes[rel.replace(/\\/g, "/")] = sha256(buf);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(extDir, "package.json"), "utf8"));
  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        version: pkg.version,
        extDir,
        createdAt: new Date().toISOString(),
        hashes,
      },
      null,
      2,
    ),
    "utf8",
  );

  return backupDir;
}

function applyPatch(
  extDir,
  {
    dictPath = DEFAULT_DICT_PATH,
    backupRoot = getDefaultBackupRoot(),
    forceDefaultKo = false,
    force = false,
  } = {},
) {
  if (!isClaudeCodeExtDir(extDir)) {
    throw new Error(`Not a valid Anthropic Claude Code extension directory: ${extDir}`);
  }

  const { dict, dictHash } = loadDictionary(dictPath);
  const existingMarker = readMarker(extDir);

  if (
    !force &&
    existingMarker &&
    existingMarker.dictHash === dictHash &&
    existingMarker.patcherVersion === PATCHER_VERSION &&
    existingMarker.forceDefaultKo === forceDefaultKo
  ) {
    return {
      status: "already-patched",
      extDir,
      version: existingMarker.version,
      stats: existingMarker.stats,
    };
  }

  const backupDir = ensureBackup(extDir, backupRoot);
  const backupManifest = JSON.parse(fs.readFileSync(path.join(backupDir, "manifest.json"), "utf8"));

  // Always read clean originals from backupDir
  const origPkgRaw = fs.readFileSync(path.join(backupDir, "package.json"), "utf8");
  const origPkg = JSON.parse(origPkgRaw);
  const origExtJs = fs.readFileSync(path.join(backupDir, "extension.js"), "utf8");
  const origWebviewJs = fs.readFileSync(path.join(backupDir, "webview", "index.js"), "utf8");

  // 1. Patch package.json -> package.nls.json + package.nls.ko.json
  const pkgPatched = patchPackageJson(origPkg, dict.packageJson || {}, { forceDefaultKo });

  // 2. Patch extension.js (AST + syntax verified)
  const extPatched = patchJsBundle(origExtJs, dict.extension || {});

  // 3. Patch webview/index.js (AST + optional runtime slash dict + syntax verified)
  const wvPatched = patchJsBundle(origWebviewJs, dict.webview || {}, {
    runtimeSlashDict: dict.runtimeSlash || null,
  });

  // 4. Patch walkthrough markdown files
  const wtPatched = [];
  const wtDict = dict.walkthrough || {};
  const wtDir = path.join(backupDir, "resources", "walkthrough");
  if (fs.existsSync(wtDir)) {
    for (const name of fs.readdirSync(wtDir).filter((f) => f.endsWith(".md")).sort()) {
      if (typeof wtDict[name] === "string" && wtDict[name].length > 0) {
        wtPatched.push({
          rel: path.join("resources", "walkthrough", name),
          content: wtDict[name],
        });
      }
    }
  }

  // Write all files only after every AST parse & validation succeeded
  atomicWriteFile(path.join(extDir, "package.json"), JSON.stringify(pkgPatched.packageJson, null, "\t"));
  atomicWriteFile(path.join(extDir, "package.nls.json"), JSON.stringify(pkgPatched.nlsDefault, null, 2));
  atomicWriteFile(path.join(extDir, "package.nls.ko.json"), JSON.stringify(pkgPatched.nlsKo, null, 2));
  atomicWriteFile(path.join(extDir, "extension.js"), extPatched.code);
  atomicWriteFile(path.join(extDir, "webview", "index.js"), wvPatched.code);
  for (const wt of wtPatched) {
    atomicWriteFile(path.join(extDir, wt.rel), wt.content);
  }

  const stats = {
    packageJson: pkgPatched.stats,
    extensionJs: extPatched.stats,
    webviewJs: wvPatched.stats,
    walkthroughCount: wtPatched.length,
  };

  const markerData = {
    patcherVersion: PATCHER_VERSION,
    dictVersion: dict.meta?.dictVersion || "1.0.0",
    dictHash,
    forceDefaultKo,
    version: origPkg.version,
    patchedAt: new Date().toISOString(),
    backupDir,
    originalHashes: backupManifest.hashes,
    stats,
  };
  atomicWriteFile(path.join(extDir, MARKER_FILENAME), JSON.stringify(markerData, null, 2));

  return {
    status: "patched",
    extDir,
    version: origPkg.version,
    backupDir,
    stats,
  };
}

function revertPatch(extDir, { backupRoot = getDefaultBackupRoot() } = {}) {
  const marker = readMarker(extDir);
  const folderName = path.basename(extDir);
  const candidateBackupDirs = [
    marker?.backupDir,
    path.join(backupRoot, folderName),
    path.join(getDefaultBackupRoot(), folderName),
  ].filter(Boolean);

  let backupDir = null;
  for (const d of candidateBackupDirs) {
    if (fs.existsSync(path.join(d, "manifest.json"))) {
      backupDir = d;
      break;
    }
  }

  if (!backupDir) {
    return { status: "no-backup", extDir };
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(backupDir, "manifest.json"), "utf8"));
  const restored = [];

  for (const [relPosix, expectedHash] of Object.entries(manifest.hashes || {})) {
    const rel = relPosix.split("/").join(path.sep);
    const src = path.join(backupDir, rel);
    const dst = path.join(extDir, rel);
    if (!fs.existsSync(src)) {
      throw new Error(`Backup file missing: ${src}`);
    }
    const buf = fs.readFileSync(src);
    if (expectedHash && sha256(buf) !== expectedHash) {
      throw new Error(`Backup integrity mismatch for ${rel}`);
    }
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, buf);
    restored.push(relPosix);
  }

  for (const generated of ["package.nls.json", "package.nls.ko.json", MARKER_FILENAME]) {
    const p = path.join(extDir, generated);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  return { status: "reverted", extDir, version: manifest.version, restoredCount: restored.length };
}

function getStatus(extDir) {
  const marker = readMarker(extDir);
  const pkg = JSON.parse(fs.readFileSync(path.join(extDir, "package.json"), "utf8"));
  return {
    extDir,
    version: pkg.version,
    patched: Boolean(marker),
    marker,
  };
}

function extractUntranslatedForExtension(extDir, { dictPath = DEFAULT_DICT_PATH } = {}) {
  const { dict } = loadDictionary(dictPath);
  const marker = readMarker(extDir);
  const baseDir = marker?.backupDir && fs.existsSync(path.join(marker.backupDir, "manifest.json"))
    ? marker.backupDir
    : extDir;

  const pkg = JSON.parse(fs.readFileSync(path.join(baseDir, "package.json"), "utf8"));
  const pkgCheck = patchPackageJson(pkg, dict.packageJson || {});
  const extCode = fs.readFileSync(path.join(baseDir, "extension.js"), "utf8");
  const wvCode = fs.readFileSync(path.join(baseDir, "webview", "index.js"), "utf8");

  return {
    version: pkg.version,
    packageJson: pkgCheck.stats.untranslated,
    extensionJs: extractUntranslatedJs(extCode, dict.extension || {}),
    webviewJs: extractUntranslatedJs(wvCode, dict.webview || {}),
  };
}

module.exports = {
  MARKER_FILENAME,
  PATCHER_VERSION,
  DEFAULT_DICT_PATH,
  getDefaultBackupRoot,
  getDefaultExtensionRoots,
  findClaudeCodeExtensions,
  loadDictionary,
  readMarker,
  applyPatch,
  revertPatch,
  getStatus,
  extractUntranslatedForExtension,
};
