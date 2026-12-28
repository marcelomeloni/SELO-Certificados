import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import type { AppConfig } from "../config/app-config.js";
import type { PdfContent } from "../types.js";
import { sha256Hex } from "../utils/hash.js";
import { createCertificateService } from "./certificate-service.js";
import { createCertificateStore } from "./certificate-store.js";
import { createOnChainRegistry } from "./on-chain-registry.js";
import type { PdfRenderer } from "./pdf-renderer.js";

const TEXT_ENCODER = new TextEncoder();

function createTestConfig(dataDir: string): AppConfig {
  return {
    port: 4000,
    frontendOrigin: "http://localhost:3000",
    browserExecutablePath: null,
    dataDir,
    rpcUrl: null,
    registryAddress: null,
    issuerPrivateKey: null,
    explorerTxBaseUrl: "https://sepolia.etherscan.io/tx/",
  };
}

function createFakeRenderer(): PdfRenderer {
  return {
    async render(content: PdfContent) {
      return TEXT_ENCODER.encode(`PDF ${content.id} ${content.name} ${content.verifyUrl}`);
    },
    async close() {},
  };
}

describe("CertificateService", () => {
  it("gera, consulta e verifica por ID e por PDF", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "selo-test-"));
    try {
      const config = createTestConfig(dataDir);
      const service = createCertificateService({
        config,
        store: createCertificateStore(dataDir),
        renderer: createFakeRenderer(),
        registry: createOnChainRegistry(config),
      });

      const record = await service.generate("Marcelo Meloni");
      assert.match(record.id, /^[0-9A-F]{4}-[0-9A-F]{4}$/);
      assert.equal(record.transactionUrl, "");
      assert.equal(record.originalUrl, `/certificates/${record.id}/pdf`);

      const found = await service.findById(record.id.toLowerCase());
      assert.equal(found?.name, "Marcelo Meloni");

      const pdf = await service.getPdf(record.id);
      assert.ok(pdf);
      assert.equal(pdf.fileName, `selo-${record.id}-original.pdf`);
      assert.ok(record.pdfBase64);
      assert.deepEqual(
        new Uint8Array(Buffer.from(record.pdfBase64, "base64")),
        pdf.bytes,
      );

      const authenticById = await service.verifyById(record.id, pdf.bytes);
      assert.equal(authenticById.authentic, true);

      const authenticByPdf = await service.verifyByPdf(pdf.bytes);
      assert.equal(authenticByPdf.authentic, true);
      assert.equal(authenticByPdf.id, record.id);

      const tamperedBytes = TEXT_ENCODER.encode("PDF adulterado");
      assert.equal((await service.verifyById(record.id, tamperedBytes)).authentic, false);
      assert.equal((await service.verifyByPdf(tamperedBytes)).authentic, false);

      assert.equal(await service.findById("0000-0000"), null);
      assert.equal((await service.verifyById("0000-0000", pdf.bytes)).authentic, false);
      assert.equal((await service.getPdf("0000-0000")), null);
      assert.equal(sha256Hex(pdf.bytes).length, 64);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});
