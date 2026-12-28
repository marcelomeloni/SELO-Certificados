import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderQrSvg } from "../utils/qr-code.js";
import type { PdfContent } from "../types.js";

interface FontFace {
  readonly family: string;
  readonly weight: string;
  readonly file: string;
}

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));

const FONT_FACES: readonly FontFace[] = [
  { family: "DM Sans", weight: "100 1000", file: "dm-sans-latin.woff2" },
  { family: "Instrument Serif", weight: "400", file: "instrument-serif-latin.woff2" },
  { family: "IBM Plex Mono", weight: "400", file: "ibm-plex-mono-400-latin.woff2" },
  { family: "IBM Plex Mono", weight: "500", file: "ibm-plex-mono-500-latin.woff2" },
];

let cachedFontFaces: string | null = null;

export function renderCertificateHtml(content: PdfContent): string {
  const template = readFileSync(resolveExisting(templateCandidates()), "utf8");
  return template
    .replaceAll("{{FONT_FACES}}", loadFontFaces())
    .replaceAll("{{NAME}}", escapeHtml(content.name))
    .replaceAll("{{ID}}", escapeHtml(content.id))
    .replaceAll("{{VERIFY_URL}}", escapeHtml(content.verifyUrl))
    .replaceAll("{{QR_SVG}}", renderQrSvg(content.verifyUrl));
}

function loadFontFaces(): string {
  if (cachedFontFaces !== null) {
    return cachedFontFaces;
  }
  cachedFontFaces = FONT_FACES.map((font) => {
    const base64 = readFileSync(resolveExisting(fontCandidates(font.file))).toString("base64");
    return `@font-face { font-family: "${font.family}"; font-style: normal; font-weight: ${font.weight}; src: url("data:font/woff2;base64,${base64}") format("woff2"); }`;
  }).join("\n");
  return cachedFontFaces;
}

// Layouts possíveis: src/ (tsx), dist/ (build) e raiz do deploy serverless.
function templateCandidates(): string[] {
  return [
    path.join(MODULE_DIR, "certificate.html"),
    path.join(process.cwd(), "src", "templates", "certificate.html"),
    path.join(process.cwd(), "dist", "templates", "certificate.html"),
  ];
}

function fontCandidates(file: string): string[] {
  return [
    path.resolve(MODULE_DIR, "..", "..", "assets", "fonts", file),
    path.join(process.cwd(), "assets", "fonts", file),
    path.join(process.cwd(), "dist", "assets", "fonts", file),
  ];
}

function resolveExisting(candidates: readonly string[]): string {
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error(`Arquivo do template não encontrado: ${candidates[0]}`);
  }
  return found;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
