#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const nls = JSON.parse(fs.readFileSync(path.join(ROOT, "package.nls.json"), "utf8"));

const displayName = nls.displayName || pkg.displayName;
const description = nls.description || pkg.description;
const outVsix = path.join(DIST_DIR, `${pkg.publisher}.${pkg.name}-${pkg.version}.vsix`);

fs.mkdirSync(DIST_DIR, { recursive: true });

const FILES = [
  "package.json",
  "package.nls.json",
  "package.nls.ko.json",
  "extension.js",
  "README.md",
  "CHANGELOG.md",
  "LICENSE",
  "resources/icon.png",
  "core/ast-patcher.js",
  "core/patch-manager.js",
  "core/cli.js",
  "data/translations.json",
  "node_modules/acorn/package.json",
  "node_modules/acorn/LICENSE",
  "node_modules/acorn/dist/acorn.js",
];

for (const rel of FILES) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) {
    throw new Error(`VSIX 패키징 필수 파일 누락: ${abs}`);
  }
}

const xmlEscape = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const contentTypesXml = `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension=".json" ContentType="application/json"/>
  <Default Extension=".js" ContentType="application/javascript"/>
  <Default Extension=".md" ContentType="text/markdown"/>
  <Default Extension=".png" ContentType="image/png"/>
  <Default Extension=".vsixmanifest" ContentType="text/xml"/>
  <Default Extension=".txt" ContentType="text/plain"/>
  <Override PartName="/extension/LICENSE" ContentType="text/plain"/>
</Types>
`;

const vsixManifestXml = `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="${xmlEscape(pkg.name)}" Version="${xmlEscape(pkg.version)}" Publisher="${xmlEscape(pkg.publisher)}"/>
    <DisplayName>${xmlEscape(displayName)}</DisplayName>
    <Description xml:space="preserve">${xmlEscape(description)}</Description>
    <Tags>${xmlEscape((pkg.keywords || []).join(","))}</Tags>
    <Categories>${xmlEscape((pkg.categories || []).join(","))}</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="${xmlEscape(pkg.engines.vscode)}" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui,workspace" />
      <Property Id="Microsoft.VisualStudio.Code.LocalizedLanguages" Value="ko" />
      <Property Id="Microsoft.VisualStudio.Services.Links.Source" Value="${xmlEscape(pkg.repository.url)}" />
      <Property Id="Microsoft.VisualStudio.Services.Links.Getstarted" Value="${xmlEscape(pkg.homepage)}" />
      <Property Id="Microsoft.VisualStudio.Services.Links.Support" Value="${xmlEscape(pkg.bugs.url)}" />
    </Properties>
    <License>extension/LICENSE</License>
    <Icon>extension/resources/icon.png</Icon>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code"/>
  </Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Changelog" Path="extension/CHANGELOG.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/resources/icon.png" Addressable="true" />
  </Assets>
</PackageManifest>
`;

const pyScript = `
import json, os, sys, zipfile

root, out_vsix, files_json, ct_xml, mf_xml = sys.argv[1:6]
files = json.loads(files_json)

with zipfile.ZipFile(out_vsix, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    zf.writestr("[Content_Types].xml", ct_xml.encode("utf-8"))
    zf.writestr("extension.vsixmanifest", mf_xml.encode("utf-8"))
    for rel in files:
        zf.write(os.path.join(root, rel), "extension/" + rel)

print(f"Built {out_vsix} ({os.path.getsize(out_vsix):,} bytes, {len(files) + 2} entries)")
`;

execFileSync("python3", ["-c", pyScript, ROOT, outVsix, JSON.stringify(FILES), contentTypesXml, vsixManifestXml], {
  stdio: "inherit",
});
