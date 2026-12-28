import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const CATALOG_FILE = "certificates.json";
const PDF_DIRECTORY = "pdfs";
export function createCertificateStore(dataDir) {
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
            return (Object.values(entries).find((entry) => entry.pdfHash === normalized) ?? null);
        },
        readPdf(entry) {
            return new Uint8Array(readFileSync(path.join(pdfDir, entry.pdfFileName)));
        },
    };
}
function loadCatalog(catalogPath) {
    if (!existsSync(catalogPath)) {
        return {};
    }
    try {
        const parsed = JSON.parse(readFileSync(catalogPath, "utf8"));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            return parsed;
        }
    }
    catch {
        return {};
    }
    return {};
}
