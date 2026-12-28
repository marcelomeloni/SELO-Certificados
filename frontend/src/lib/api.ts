import { normalizeCertificateId } from "@/lib/format";
import { DemoCertificateApi } from "@/lib/demo-certificate";
import {
  AUTHENTIC_MESSAGE,
  NOT_FOUND_MESSAGE,
  TAMPERED_MESSAGE,
} from "@/lib/messages";
import type {
  CertificateApi,
  CertificateRecord,
  RegistryLookup,
  VerificationOutcome,
} from "@/lib/types";

interface CertificatePayload {
  id: string;
  name: string;
  issuedAt: string;
  transactionUrl: string;
  originalUrl: string;
  pdfBase64?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");

export function createCertificateApi(): CertificateApi {
  return API_BASE_URL
    ? new HttpCertificateApi(API_BASE_URL)
    : new DemoCertificateApi();
}

class HttpCertificateApi implements CertificateApi {
  constructor(private readonly baseUrl: string) {}

  async generate(name: string): Promise<CertificateRecord> {
    const response = await fetch(`${this.baseUrl}/certificates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) {
      throw new Error("Não foi possível gerar o certificado.");
    }
    return toRecord((await response.json()) as CertificatePayload);
  }

  async findById(id: string): Promise<CertificateRecord | null> {
    const response = await fetch(
      `${this.baseUrl}/certificates/${encodeURIComponent(normalizeCertificateId(id))}`,
    );
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error("Não foi possível consultar o registro.");
    }
    return toRecord((await response.json()) as CertificatePayload);
  }

  async lookupRegistry(id: string): Promise<RegistryLookup> {
    const record = await this.findById(id);
    return { status: record ? "registered" : "not-found", record };
  }

  async verify(id: string, file: File): Promise<VerificationOutcome> {
    const body = new FormData();
    body.append("file", file);
    const response = await fetch(
      `${this.baseUrl}/certificates/${encodeURIComponent(normalizeCertificateId(id))}/verify`,
      { method: "POST", body },
    );
    if (response.status === 404) {
      return { authentic: false, message: NOT_FOUND_MESSAGE };
    }
    if (!response.ok) {
      throw new Error("Não foi possível conferir o arquivo.");
    }
    const payload = (await response.json()) as { authentic: boolean; id?: string };
    return {
      authentic: payload.authentic,
      message: payload.authentic ? AUTHENTIC_MESSAGE : TAMPERED_MESSAGE,
      id: payload.id,
    };
  }

  async verifyByPdf(file: File): Promise<VerificationOutcome> {
    const body = new FormData();
    body.append("file", file);
    const response = await fetch(`${this.baseUrl}/certificates/verify`, {
      method: "POST",
      body,
    });
    if (!response.ok) {
      throw new Error("Não foi possível conferir o arquivo.");
    }
    const payload = (await response.json()) as { authentic: boolean; id?: string };
    return {
      authentic: payload.authentic,
      message: payload.authentic ? AUTHENTIC_MESSAGE : TAMPERED_MESSAGE,
      id: payload.id,
    };
  }

  async download(record: CertificateRecord): Promise<void> {
    const blob = record.pdfBase64
      ? new Blob([decodeBase64(record.pdfBase64)], { type: "application/pdf" })
      : await this.fetchPdfBlob(record.originalUrl);
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `selo-${record.id}-original.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), REVOKE_DELAY_MS);
  }

  private async fetchPdfBlob(path: string): Promise<Blob> {
    const url = /^https?:\/\//.test(path) ? path : `${this.baseUrl}${path}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Não foi possível baixar o PDF.");
    }
    return response.blob();
  }
}

const REVOKE_DELAY_MS = 1000;

function decodeBase64(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function toRecord(payload: CertificatePayload): CertificateRecord {
  return { ...payload, demo: false };
}
