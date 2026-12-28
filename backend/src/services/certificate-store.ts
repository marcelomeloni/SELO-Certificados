import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { StoredCertificate } from "../types.js";

const CATALOG_FILE = "certificates.json";
const PDF_DIRECTORY = "pdfs";

export interface CertificateStore {
  save(entry: StoredCertificate, pdf: Uint8Array): void;
  findById(id: string): StoredCertificate | null;
  findByPdfHash(pdfHash: string): StoredCertificate | null;
  readPdf(entry: StoredCertificate): Uint8Array;
}

export function createCertificateStore(dataDir: string): CertificateStore {
  const catalogPath = path.join(dataDir, CATALOG_FILE);
  const pdfDir = path.join(dataDir, PDF_DIRECTORY);
  mkdirSync(pdfDir, { recursive: true });
  const entries = loadCatalog(catalogPath);

  return {
    save(entry, pdf) {
      writeFileSync(path.join(pdfDir, entry.pdfFileName), pdf);
      entries[entry.id] = entry;
      writeFileSync(catalogPath, JSON.stringify(entries, null, 2), "utf8");
    },
    findById(id) {
      return entries[id] ?? null;
    },
    findByPdfHash(pdfHash) {
      const normalized = pdfHash.toLowerCase();
      return (
        Object.values(entries).find((entry) => entry.pdfHash === normalized) ?? null
      );
    },
    readPdf(entry) {
      return new Uint8Array(readFileSync(path.join(pdfDir, entry.pdfFileName)));
    },
  };
}

function loadCatalog(catalogPath: string): Record<string, StoredCertificate> {
  if (!existsSync(catalogPath)) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(readFileSync(catalogPath, "utf8"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, StoredCertificate>;
    }
  } catch {
    return {};
  }
  return {};
}
