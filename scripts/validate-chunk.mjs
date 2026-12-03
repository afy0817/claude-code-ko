#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORK_DIR = path.resolve(__dirname, "..", "work");
const CHUNKS_DIR = path.join(WORK_DIR, "chunks");
const OUT_DIR = path.join(WORK_DIR, "out");

function extractPlaceholders(str) {
  const out = [];
  const re = /\$\{(\d+)\}/g;
  let m;
  while ((m = re.exec(str)) !== null) out.push(Number(m[1]));
  return out.sort((a, b) => a - b);
}

function extractUrls(str) {
  return [...str.matchAll(/https?:\/\/[^\s)>"'`]+/g)].map((m) => m[0]);
}

function hasCjkNonKorean(str) {
  // Hiragana, Katakana, CJK Unified Ideographs
  return /[\u3040-\u30ff\u4e00-\u9fff]/.test(str);
}

function hasEmoji(str) {
  return /\p{Extended_Pictographic}/u.test(str);
}

function validateChunk(numStr) {
  const nn = numStr.padStart(2, "0");
  const inPath = path.join(CHUNKS_DIR, `chunk_${nn}.json`);
  const outPath = path.join(OUT_DIR, `chunk_${nn}.json`);
  if (!fs.existsSync(inPath)) {
    console.error(`입력 청크 없음: ${inPath}`);
    return 1;
  }
  if (!fs.existsSync(outPath)) {
    console.error(`출력 청크 없음: ${outPath}`);
    return 1;
  }

  const items = JSON.parse(fs.readFileSync(inPath, "utf8"));
  let outObj;
  try {
    outObj = JSON.parse(fs.readFileSync(outPath, "utf8"));
  } catch (e) {
    console.error(`[chunk_${nn}] JSON 파싱 실패: ${e.message}`);
    return 1;
  }

  const errors = [];
  const warns = [];
  let translatedCount = 0;
  let skippedCount = 0;

  for (const item of items) {
    if (!Object.prototype.hasOwnProperty.call(outObj, item.id)) {
      errors.push(`[${item.id}] 누락됨 (원문: ${item.en.slice(0, 60)})`);
      continue;
    }
    const ko = outObj[item.id];
    if (ko === null) {
      if (item.target === "packageJson") {
        errors.push(`[${item.id}] packageJson 항목은 null 제외 불가: ${item.en}`);
      } else {
        skippedCount++;
      }
      continue;
    }
    if (typeof ko !== "string" || ko.trim().length === 0) {
      errors.push(`[${item.id}] 빈 문자열 또는 잘못된 타입`);
      continue;
    }

    translatedCount++;

    // Placeholder check
    const srcPh = extractPlaceholders(item.en);
    const dstPh = extractPlaceholders(ko);
    if (srcPh.length !== dstPh.length || srcPh.some((v, i) => v !== dstPh[i])) {
      errors.push(`[${item.id}] 플레이스홀더 불일치: 원문=${JSON.stringify(srcPh)} vs 번역=${JSON.stringify(dstPh)} | 원문="${item.en}" | 번역="${ko}"`);
    }

    // URL check
    for (const url of extractUrls(item.en)) {
      if (!ko.includes(url)) {
        errors.push(`[${item.id}] URL 누락: ${url}`);
      }
    }

    // Japanese/Hanja check (except when present in original)
    if (hasCjkNonKorean(ko) && !hasCjkNonKorean(item.en)) {
      errors.push(`[${item.id}] 일본어/한자 포함: ${ko}`);
    }

    // Emoji check (except when present in original)
    if (hasEmoji(ko) && !hasEmoji(item.en)) {
      errors.push(`[${item.id}] 이모지 포함: ${ko}`);
    }

    // Leading/trailing space check for JSX fragments (warn only)
    if (item.en.startsWith(" ") && !ko.startsWith(" ") && item.ctx === "prop:children") {
      warns.push(`[${item.id}] 앞 공백 확인 필요: 원문="${item.en}" -> 번역="${ko}"`);
    }
    if (item.en.endsWith(" ") && !ko.endsWith(" ") && item.ctx === "prop:children") {
      warns.push(`[${item.id}] 뒤 공백 확인 필요: 원문="${item.en}" -> 번역="${ko}"`);
    }
  }

  // Check unexpected extra keys
  const validIds = new Set(items.map((x) => x.id));
  for (const k of Object.keys(outObj)) {
    if (!validIds.has(k)) {
      errors.push(`[${k}] 입력 청크에 없는 알 수 없는 ID`);
    }
  }

  console.log(
    `[chunk_${nn}] 총 ${items.length}개 | 번역 ${translatedCount}개 | 제외(null) ${skippedCount}개 | 오류 ${errors.length}건 | 경고 ${warns.length}건`,
  );
  for (const e of errors.slice(0, 30)) console.error("  ERR:", e);
  if (errors.length > 30) console.error(`  ... 외 ${errors.length - 30}건 오류`);
  return errors.length;
}

const args = process.argv.slice(2);
let totalErr = 0;
if (args.length === 0 || args[0] === "all") {
  const files = fs.readdirSync(CHUNKS_DIR).filter((f) => /^chunk_\d+\.json$/.test(f)).sort();
  for (const f of files) {
    const num = f.match(/\d+/)[0];
    totalErr += validateChunk(num);
  }
} else {
  for (const a of args) totalErr += validateChunk(a);
}

process.exit(totalErr > 0 ? 1 : 0);
