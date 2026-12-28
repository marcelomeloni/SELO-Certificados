import type { AppConfig } from "../config/app-config.js";
import type { CertificateRecord, PdfFile, StoredCertificate, VerificationOutcome } from "../types.js";
import { createCertificateId, isValidCertificateId, normalizeCertificateId } from "../utils/certificate-id.js";
import { sha256Hex, toHex32 } from "../utils/hash.js";
import { AUTHENTIC_MESSAGE, NOT_FOUND_MESSAGE, TAMPERED_MESSAGE } from "../utils/messages.js";
import type { CertificateStore } from "./certificate-store.js";
import type { OnChainRegistry } from "./on-chain-registry.js";
import type { PdfRenderer } from "./pdf-renderer.js";

export interface CertificateServiceDependencies {
  readonly config: AppConfig;
  readonly store: CertificateStore;
  readonly renderer: PdfRenderer;
  readonly registry: OnChainRegistry;
}

export interface CertificateService {
  generate(name: string): Promise<CertificateRecord>;
  findById(id: string): Promise<CertificateRecord | null>;
  getPdf(id: string): Promise<PdfFile | null>;
  verifyById(id: string, fileBytes: Uint8Array): Promise<VerificationOutcome>;
  verifyByPdf(fileBytes: Uint8Array): Promise<VerificationOutcome>;
  close(): Promise<void>;
}

export function createCertificateService(
  dependencies: CertificateServiceDependencies,
): CertificateService {
  const { config, store, renderer, registry } = dependencies;

  return {
    async generate(name: string): Promise<CertificateRecord> {
      const id = createUniqueId(store);
      const issuedAt = new Date().toISOString();
      const pdfFileName = `selo-${id}-original.pdf`;
      const bytes = await renderer.render({
        id,
        name,
        verifyUrl: `${config.frontendOrigin}/?id=${id}`,
      });
      const pdfHash = sha256Hex(bytes);
      const txHash = await registry.register(id, toHex32(pdfHash));
      const transactionUrl = txHash
        ? `${config.explorerTxBaseUrl}${txHash}`
        : "";

      const entry: StoredCertificate = {
        id,
        name,
        issuedAt,
        pdfHash,
        pdfFileName,
        transactionUrl,
      };
      store.save(entry, bytes);
      return {
        ...toRecord(entry),
        pdfBase64: Buffer.from(bytes).toString("base64"),
      };
    },

    async findById(rawId: string): Promise<CertificateRecord | null> {
      const id = normalizeCertificateId(rawId);
      const stored = store.findById(id);
      if (stored) {
        return toRecord(stored);
      }
      const chainHash = await registry.findPdfHashById(id);
      if (!chainHash) {
        return null;
      }
      return {
        id,
        name: "",
        issuedAt: "",
        transactionUrl: "",
        originalUrl: `/certificates/${id}/pdf`,
      };
    },

    async getPdf(rawId: string): Promise<PdfFile | null> {
      const entry = store.findById(normalizeCertificateId(rawId));
      return entry
        ? { fileName: entry.pdfFileName, bytes: store.readPdf(entry) }
        : null;
    },

    async verifyById(rawId: string, fileBytes: Uint8Array): Promise<VerificationOutcome> {
      const id = normalizeCertificateId(rawId);
      if (!isValidCertificateId(id)) {
        return { authentic: false, message: NOT_FOUND_MESSAGE };
      }

      const stored = store.findById(id);
      const expectedHash =
        stored?.pdfHash ?? (await registry.findPdfHashById(id))?.replace(/^0x/, "");
      if (!expectedHash) {
        return { authentic: false, message: NOT_FOUND_MESSAGE };
      }

      const actualHash = sha256Hex(fileBytes);
      return actualHash === expectedHash.toLowerCase()
        ? { authentic: true, message: AUTHENTIC_MESSAGE, id }
        : { authentic: false, message: TAMPERED_MESSAGE, id };
    },

    async verifyByPdf(fileBytes: Uint8Array): Promise<VerificationOutcome> {
      const pdfHash = sha256Hex(fileBytes);
      const stored = store.findByPdfHash(pdfHash);
      const id = stored?.id ?? (await registry.findIdByPdfHash(toHex32(pdfHash)));
      return id
        ? { authentic: true, message: AUTHENTIC_MESSAGE, id }
        : { authentic: false, message: TAMPERED_MESSAGE };
    },

    async close(): Promise<void> {
      await renderer.close();
    },
  };
}

function createUniqueId(store: CertificateStore): string {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const id = createCertificateId();
    if (!store.findById(id)) {
      return id;
    }
  }
  throw new Error("Não foi possível gerar um ID único.");
}

function toRecord(entry: StoredCertificate): CertificateRecord {
  return {
    id: entry.id,
    name: entry.name,
    issuedAt: entry.issuedAt,
    transactionUrl: entry.transactionUrl,
    originalUrl: `/certificates/${entry.id}/pdf`,
  };
}
