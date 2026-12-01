#!/usr/bin/env node
// Rebuild the public resume PDF (public/Kishore_K_Sharma_Resume.pdf) from the
// resume HTML source, so the downloadable copy never drifts from the resume.
//
//   npm run resume:pdf
//   npm run resume:pdf -- --src /path/to/Kishore_Kumar_Sharma_Resume_source.html
//
// The public copy is redacted: the phone number and the client program name
// are removed. After redaction the HTML is checked again, and the script
// refuses to write the PDF if anything that should have been removed is
// still there (e.g. the source markup changed and a pattern stopped matching).
//
// Needs Google Chrome or Chromium installed. Set CHROME_PATH to override.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "Kishore_K_Sharma_Resume.pdf");
const DEFAULT_SRC = path.join(
  os.homedir(),
  "Documents",
  "Resumes",
  "Kishore_Kumar_Sharma_Resume_source.html"
);

// What to strip from the public copy. `pattern` removes it; `mustNotRemain`
// is the safety check run on the result.
const REDACTIONS = [
  {
    name: "phone number",
    pattern: /\s*·\s*<a href="tel:[^"]*">[^<]*<\/a>/g,
    mustNotRemain: [/tel:/i, /\+91[\s-]?\d{5}/],
  },
  {
    name: "client program name",
    pattern: /\bfor the DIA program,\s*/g,
    mustNotRemain: [/\bDIA\b/],
  },
];

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

function fail(msg) {
  console.error(`[resume:pdf] ${msg}`);
  process.exit(1);
}

function main() {
  const src = path.resolve(argValue("--src") ?? process.env.RESUME_SRC ?? DEFAULT_SRC);
  if (!fs.existsSync(src)) fail(`source not found: ${src} (pass --src <file>)`);

  let html = fs.readFileSync(src, "utf8");
  for (const r of REDACTIONS) {
    const before = html;
    html = html.replace(r.pattern, "");
    if (html === before) console.warn(`[resume:pdf] note: no ${r.name} found to remove`);
  }

  // Safety check on visible text only (tags stripped), plus raw tel: links.
  const text = html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ");
  for (const r of REDACTIONS) {
    for (const re of r.mustNotRemain) {
      if (re.test(text) || (re.source.includes("tel") && re.test(html))) {
        fail(`${r.name} still present after redaction — update REDACTIONS. PDF not written.`);
      }
    }
  }

  const chrome = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  if (!chrome) fail("Chrome/Chromium not found — set CHROME_PATH.");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "resume-pdf-"));
  const tmpHtml = path.join(tmpDir, "resume.html");
  const tmpPdf = path.join(tmpDir, "resume.pdf");
  fs.writeFileSync(tmpHtml, html);

  try {
    execFileSync(
      chrome,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        `--print-to-pdf=${tmpPdf}`,
        `file://${tmpHtml}`,
      ],
      { stdio: "ignore", timeout: 60_000 }
    );
    if (!fs.existsSync(tmpPdf) || fs.statSync(tmpPdf).size === 0) fail("Chrome produced no PDF.");
    fs.copyFileSync(tmpPdf, OUT);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const kb = (fs.statSync(OUT).size / 1024).toFixed(1);
  console.log(`[resume:pdf] wrote ${path.relative(ROOT, OUT)} (${kb} KB) from ${src}`);
  console.log(`[resume:pdf] removed: ${REDACTIONS.map((r) => r.name).join(", ")}`);
}

main();
