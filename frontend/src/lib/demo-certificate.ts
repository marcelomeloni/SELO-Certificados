import { createCertificateId, normalizeCertificateId } from "@/lib/format";
import {
  AUTHENTIC_MESSAGE,
  NOT_FOUND_MESSAGE,
  TAMPERED_MESSAGE,
} from "@/lib/messages";
import { TESTNET_EXPLORER_URL } from "@/lib/site";
import type {
  CertificateApi,
  CertificateRecord,
  RegistryLookup,
  VerificationOutcome,
} from "@/lib/types";

const STORAGE_KEY = "selo.demo.records.v1";
const REGISTRATION_DELAY_MS = 1100;
const VERIFICATION_DELAY_MS = 450;
const REVOKE_DELAY_MS = 1000;

interface DemoEntry {
  id: string;
  name: string;
  issuedAt: string;
  hash: string;
}

interface CertificateContent {
  id: string;
  name: string;
  issuedAt: string;
}

const entries: Record<string, DemoEntry> = loadEntries();

export function sha256Hex(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  return crypto.subtle
    .digest("SHA-256", bytes)
    .then((digest) =>
      Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join(""),
    );
}

export function buildCertificatePdf(
  content: CertificateContent,
): Uint8Array<ArrayBuffer> {
  const stream = [
    "0.31 0.27 0.90 RG",
    "2 w",
    "40 40 515 762 re S",
    "0.31 0.27 0.90 rg",
    "BT /F2 26 Tf 1 0 0 1 58 762 Tm (SELO) Tj ET",
    "0.06 0.09 0.16 rg",
    "BT /F2 14 Tf 1 0 0 1 58 730 Tm (Certificado de Demonstração em Testnet) Tj ET",
    "BT /F1 11 Tf 1 0 0 1 58 680 Tm (Certificamos que) Tj ET",
    `BT /F2 22 Tf 1 0 0 1 58 648 Tm (${escapePdf(content.name)}) Tj ET`,
    "BT /F1 11 Tf 1 0 0 1 58 616 Tm (participa desta demonstração de registro e verificação de hash.) Tj ET",
    "0.28 0.33 0.41 rg",
    `BT /F1 11 Tf 1 0 0 1 58 544 Tm (ID: ${content.id}) Tj ET`,
    `BT /F1 11 Tf 1 0 0 1 58 522 Tm (Emitido em: ${content.issuedAt}) Tj ET`,
    "BT /F1 10 Tf 1 0 0 1 58 100 Tm (Verifique este arquivo em SELO para confirmar a autenticidade.) Tj ET",
  ].join("\n");
  return buildPdf(stream);
}

export class DemoCertificateApi implements CertificateApi {
  async generate(name: string): Promise<CertificateRecord> {
    await delay(REGISTRATION_DELAY_MS);
    const id = createCertificateId();
    const issuedAt = new Date().toISOString();
    const bytes = buildCertificatePdf({ id, name, issuedAt });
    const hash = await sha256Hex(bytes);
    entries[id] = { id, name, issuedAt, hash };
    saveEntries(entries);
    return toRecord(entries[id]);
  }

  async findById(id: string): Promise<CertificateRecord | null> {
    const normalized = normalizeCertificateId(id);
    await delay(VERIFICATION_DELAY_MS / 2);
    const entry = entries[normalized];
    return entry ? toRecord(entry) : null;
  }

  async lookupRegistry(id: string): Promise<RegistryLookup> {
    const record = await this.findById(id);
    return { status: record ? "registered" : "not-found", record };
  }

  async verify(id: string, file: File): Promise<VerificationOutcome> {
    const normalized = normalizeCertificateId(id);
    await delay(VERIFICATION_DELAY_MS);
    const entry = entries[normalized];
    if (!entry) {
      return { authentic: false, message: NOT_FOUND_MESSAGE };
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const hash = await sha256Hex(bytes);
    return hash === entry.hash
      ? { authentic: true, message: AUTHENTIC_MESSAGE, id: normalized }
      : { authentic: false, message: TAMPERED_MESSAGE, id: normalized };
  }

  async verifyByPdf(file: File): Promise<VerificationOutcome> {
    await delay(VERIFICATION_DELAY_MS);
    const hash = await sha256Hex(new Uint8Array(await file.arrayBuffer()));
    const found = Object.values(entries).find((entry) => entry.hash === hash);
    return found
      ? { authentic: true, message: AUTHENTIC_MESSAGE, id: found.id }
      : { authentic: false, message: TAMPERED_MESSAGE };
  }

  async download(record: CertificateRecord): Promise<void> {
    const bytes = buildCertificatePdf({
      id: record.id,
      name: record.name,
      issuedAt: record.issuedAt,
    });
    savePdf(bytes, `selo-${record.id}-original.pdf`);
  }
}

function toRecord(entry: DemoEntry): CertificateRecord {
  return {
    id: entry.id,
    name: entry.name,
    issuedAt: entry.issuedAt,
    transactionUrl: TESTNET_EXPLORER_URL,
    originalUrl: "",
    demo: true,
  };
}

function loadEntries(): Record<string, DemoEntry> {
  if (typeof window === "undefined") {
    return {};
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return {};
    }
    const parsed: unknown = JSON.parse(stored);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, DemoEntry>;
    }
  } catch {
    return {};
  }
  return {};
}

function saveEntries(next: Record<string, DemoEntry>): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    return;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function escapePdf(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function latin1Bytes(text: string): number[] {
  return Array.from(text, (char) => {
    const code = char.charCodeAt(0);
    return code <= 255 ? code : 63;
  });
}

function buildPdf(contentStream: string): Uint8Array<ArrayBuffer> {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream`,
  ];

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let position = 0;
  const append = (text: string) => {
    const chunk = new Uint8Array(latin1Bytes(text));
    chunks.push(chunk);
    position += chunk.length;
  };

  append("%PDF-1.4\n");
  objects.forEach((body, index) => {
    offsets.push(position);
    append(`${index + 1} 0 obj\n${body}\nendobj\n`);
  });

  const xrefOffset = position;
  append(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  offsets.forEach((offset) => {
    append(`${String(offset).padStart(10, "0")} 00000 n \n`);
  });
  append(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  const pdf = new Uint8Array(new ArrayBuffer(position));
  let cursor = 0;
  chunks.forEach((chunk) => {
    pdf.set(chunk, cursor);
    cursor += chunk.length;
  });
  return pdf;
}

function savePdf(bytes: Uint8Array<ArrayBuffer>, filename: string): void {
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}
