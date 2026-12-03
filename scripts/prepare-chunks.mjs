import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);
const {
  parseJs,
  walk,
  classifyUiContext,
  isInsideUnsafeContext,
  looksLikeNoise,
  looksLikeTemplateNoise,
  templateToPattern,
  patchPackageJson,
  findPairedComparisons,
} = require("../core/ast-patcher.js");
const { findClaudeCodeExtensions } = require("../core/patch-manager.js");

const detected = findClaudeCodeExtensions();
const EXT_DIR = process.argv[2] ? path.resolve(process.argv[2]) : detected[0]?.dir;
if (!EXT_DIR) {
  throw new Error("설치된 Anthropic Claude Code 확장을 찾지 못했습니다. 경로를 인자로 전달해 주세요.");
}
const WORK_DIR = path.join(ROOT, "work");
const CHUNKS_DIR = path.join(WORK_DIR, "chunks");
fs.mkdirSync(CHUNKS_DIR, { recursive: true });

// Filter out AI-directed prompts, internal validator/schema messages, CSS, code fragments
function isAiPromptOrInternal(str) {
  const s = str.trim();
  // AI model instructions / tool rejection messages sent to Claude
  if (s.startsWith("The user doesn't want to proceed with this tool use")) return true;
  if (s.startsWith("IMPORTANT: You *may* attempt")) return true;
  if (s.startsWith("If the user explicitly asked for the refused form")) return true;
  if (s.includes("STOP what you are doing and wait for the user")) return true;
  if (s.includes("The match is on the command text")) return true;
  if (s.includes("refuses `git commit` options") || s.includes("refuses `git push` forms")) return true;
  if (s.includes("refuses `--base`/`-B`") || s.includes("runs `gh pr create` only in its instructed form")) return true;
  if (s.startsWith("A skill active in this turn")) return true;
  if (s.startsWith("To allow this type of action in the future, the user can add")) return true;
  if (s.startsWith("(The text is not included. Read those lines")) return true;
  if (s.startsWith("Opened the Artifact at http") || s.startsWith("Created a new Artifact at http") || s.startsWith("An earlier attempt of this call already created the Artifact")) return true;
  if (s.includes("contains a null byte")) return true;
  if (s.startsWith("must be ") || s.startsWith("must NOT ") || s.startsWith("must match ") || s.startsWith("must have ") || s.startsWith("must pass ") || s === "boolean schema is false" || s === "property name must be valid") return true;
  if (/^\d+\s+\d+\s+\d+/.test(s)) return true; // CSS margin/padding "0 0 0 2px"
  if (/^[A-Za-z0-9_-]+\([^)]*\)$/.test(s) && !s.includes(" ")) return true;
  if (s.startsWith("Command failed") && s.includes("maxBuffer")) return true;
  if (s.startsWith("maskClaims ")) return true;
  if (s.includes("Core schema meta-schema") || s === "Private Key" || s === "interpol") return true;
  if (s.startsWith("Signal listener(s) threw") || s.startsWith("End of comment missing")) return true;
  if (s.includes("stderr: ${")) return true;
  if (s.includes("<system-reminder>") || s.includes("</system-reminder>")) return true;
  if (s.startsWith("User chose to stay in plan mode") || s === "User rejected tool use") return true;
  if (s.includes("Please respond with ") || s.includes("Do not mention ") || s.includes("You are Claude")) return true;
  return false;
}

function collectJsItems(rel, { sentenceStartOffset, excludeMessageProp }) {
  const code = fs.readFileSync(path.join(EXT_DIR, rel), "utf8");
  const ast = parseJs(code);
  const paired = findPairedComparisons(ast);

  // Top-level vars referenced in strict UI contexts
  const topVars = new Map();
  for (const stmt of ast.body) {
    if (stmt.type === "VariableDeclaration") {
      for (const d of stmt.declarations) {
        if (d.id.type === "Identifier" && d.init && d.id.name.length >= 2) {
          topVars.set(d.id.name, d.init);
        }
      }
    }
  }
  const uiTopVars = new Set();
  walk(ast, [], (node, ancestors) => {
    if (node.type === "Identifier" && topVars.has(node.name)) {
      const ctx = classifyUiContext(node, ancestors);
      if (ctx) uiTopVars.add(node.name);
    }
  });

  const strict = new Map();
  const any = new Map();

  // First add strings from top-level UI vars to `any` (if safe multi-word) or `strict`
  for (const vname of uiTopVars) {
    const init = topVars.get(vname);
    walk(init, [], (node, ancestors) => {
      const parent = ancestors[ancestors.length - 1];
      if (parent?.type === "Property" && parent.key === node) return;
      if (node.type === "Literal" && typeof node.value === "string") {
        if (looksLikeNoise(node.value) || isAiPromptOrInternal(node.value)) return;
        const wordCount = node.value.trim().split(/\s+/).length;
        if (wordCount >= 2 || /[.!?…]$/.test(node.value.trim())) {
          if (!any.has(node.value)) any.set(node.value, { kind: "literal", ctx: `topvar:${vname}`, bucket: "any" });
        } else {
          if (!strict.has(node.value)) strict.set(node.value, { kind: "literal", ctx: `topvar:${vname}`, bucket: "strict" });
        }
      } else if (node.type === "TemplateLiteral" && node.expressions.length > 0) {
        const pat = templateToPattern(node);
        if (looksLikeTemplateNoise(pat) || isAiPromptOrInternal(pat)) return;
        if (!any.has(pat)) any.set(pat, { kind: "template", ctx: `topvar:${vname}`, bucket: "any" });
      }
    });
  }

  walk(ast, [], (node, ancestors) => {
    if (node.type !== "Literal" && node.type !== "TemplateLiteral") return;
    if (node.type === "Literal" && typeof node.value !== "string") return;

    if (node.type === "Literal" && paired.has(node)) {
      if (!looksLikeNoise(node.value) && !isAiPromptOrInternal(node.value)) {
        strict.set(node.value, { kind: "literal", ctx: "paired-compare", bucket: "strict" });
      }
      return;
    }

    if (isInsideUnsafeContext(node, ancestors)) return;
    const ctx = classifyUiContext(node, ancestors);

    if (node.type === "Literal") {
      const val = node.value;
      if (looksLikeNoise(val) || isAiPromptOrInternal(val)) return;
      if (ctx) {
        if (excludeMessageProp && (ctx === "prop:message" || ctx === "prop:description") && node.start < sentenceStartOffset) {
          return;
        }
        if (excludeMessageProp && ctx === "prop:message") {
          // Only keep extension prop:message if it looks like user-facing Claude notice, skip ajv/schema
          if (val.includes("schema") || val.includes("allowlist") || val.includes("was withheld") || val.includes("Unenforceable") || val.includes("Invalid entry")) {
            return;
          }
        }
        strict.set(val, { kind: "literal", ctx, bucket: "strict" });
      } else if (node.start >= sentenceStartOffset) {
        const trimmed = val.trim();
        const wordCount = trimmed.split(/\s+/).length;
        if (
          wordCount >= 2 &&
          /^[A-Z0-9"“'(]/.test(trimmed) &&
          /[a-z]{2,}/.test(trimmed) &&
          !trimmed.includes("function ") &&
          !trimmed.includes("=>") &&
          !trimmed.includes("return ") &&
          !trimmed.includes("SELECT ") &&
          !trimmed.includes("Error:") &&
          !trimmed.includes("http://") &&
          !trimmed.includes("https://") &&
          !/^[A-Z][a-z]+Error\b/.test(trimmed) &&
          !/^[A-Z][a-zA-Z0-9]+: /.test(trimmed) // skip log prefixes like "Plugin install link: ..." unless Claude Code
        ) {
          if (!any.has(val) && !strict.has(val)) {
            any.set(val, { kind: "literal", ctx: "sentence", bucket: "any" });
          }
        }
      }
    } else if (node.type === "TemplateLiteral" && node.expressions.length > 0) {
      const pat = templateToPattern(node);
      if (looksLikeTemplateNoise(pat) || isAiPromptOrInternal(pat)) return;
      if (ctx) {
        strict.set(pat, { kind: "template", ctx, bucket: "strict" });
      } else if (node.start >= sentenceStartOffset) {
        const plain = pat.replace(/\$\{\d+\}/g, "X").trim();
        if (
          plain.includes(" ") &&
          /^[A-Z0-9"“'(]/.test(plain) &&
          /[a-z]{3,}/.test(plain) &&
          !plain.includes("Error:") &&
          !plain.includes("http://") &&
          !plain.includes("https://")
        ) {
          if (!any.has(pat) && !strict.has(pat)) {
            any.set(pat, { kind: "template", ctx: "sentence-tpl", bucket: "any" });
          }
        }
      }
    }
  });

  // Also grab specific known UI helper functions in extension.js (OT switch cases, p3e, d3e, yge, etc.)
  if (rel === "extension.js") {
    for (const extra of [
      "This is not available here. Claude Code runs in an isolated environment, and this action would reach outside that environment.",
      "This is not available here. Claude Code runs in an isolated environment, and this action would run Claude Code outside it.",
      "Another session is working in this project, and only one can run at a time here. Send your message again when it has finished.",
      "Claude Code could not start. The program your organization configured cannot be used on this computer. Ask your admin.",
      "Claude Code’s new look is off for now.",
      "Accepted · ${0} ${1} removed",
      "Accept or reject change ${0} of ${1}",
      "Accept or reject this change",
      "for this session",
      "for ${0} ${1}",
      "Claude Code: click in the right side of a Claude Code diff first.",
    ]) {
      if (code.includes(extra.split("${0}")[0]) && !strict.has(extra) && !any.has(extra)) {
        any.set(extra, { kind: extra.includes("${0}") ? "template" : "literal", ctx: "known-ui", bucket: "any" });
      }
    }
  }

  // Deduplicate: if a key is in both strict and any, keep in `any` ONLY if >= 3 words, else keep in `strict`
  for (const k of [...strict.keys()]) {
    if (any.has(k)) {
      const wc = k.trim().split(/\s+/).length;
      if (wc >= 3) strict.delete(k);
      else any.delete(k);
    }
  }

  return {
    strict: [...strict.entries()].map(([en, m]) => ({ en, ...m })),
    any: [...any.entries()].map(([en, m]) => ({ en, ...m })),
  };
}

// 1. package.json
const pkg = JSON.parse(fs.readFileSync(path.join(EXT_DIR, "package.json"), "utf8"));
const pkgCheck = patchPackageJson(pkg, {});
const pkgItems = pkgCheck.stats.untranslated.map((en) => ({ en, target: "packageJson", bucket: "packageJson", ctx: "package.json" }));

// 2. extension.js
const extCollected = collectJsItems("extension.js", { sentenceStartOffset: 590000, excludeMessageProp: true });
const extItems = [
  ...extCollected.strict.map((x) => ({ ...x, target: "extension" })),
  ...extCollected.any.map((x) => ({ ...x, target: "extension" })),
];

// 3. webview/index.js
const wvCollected = collectJsItems("webview/index.js", { sentenceStartOffset: 425000, excludeMessageProp: false });
const wvItems = [
  ...wvCollected.strict.map((x) => ({ ...x, target: "webview" })),
  ...wvCollected.any.map((x) => ({ ...x, target: "webview" })),
];

console.log("=== CLEANED COUNTS ===");
console.log("packageJson:", pkgItems.length);
console.log("extension strict:", extCollected.strict.length, "any:", extCollected.any.length, "total:", extItems.length);
console.log("webview strict:", wvCollected.strict.length, "any:", wvCollected.any.length, "total:", wvItems.length);

// Write grouped chunks for translation (max ~180 items per chunk)
const allItems = [
  ...pkgItems,
  ...extItems,
  ...wvItems,
].map((item, idx) => ({ id: `k${String(idx + 1).padStart(4, "0")}`, ...item }));

fs.writeFileSync(path.join(WORK_DIR, "manifest.json"), JSON.stringify(allItems, null, 2));

const CHUNK_SIZE = 180;
let chunkNum = 0;
for (let i = 0; i < allItems.length; i += CHUNK_SIZE) {
  chunkNum++;
  const slice = allItems.slice(i, i + CHUNK_SIZE);
  const compact = slice.map(({ id, en, target, bucket, ctx }) => ({ id, en, target, bucket, ctx }));
  fs.writeFileSync(
    path.join(CHUNKS_DIR, `chunk_${String(chunkNum).padStart(2, "0")}.json`),
    JSON.stringify(compact, null, 2),
  );
}
console.log(`Total items: ${allItems.length}, written to ${chunkNum} chunks in ${CHUNKS_DIR}`);
