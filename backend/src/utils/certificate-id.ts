import { randomBytes } from "node:crypto";

const ID_PATTERN = /^[0-9A-F]{4}-[0-9A-F]{4}$/;
const HEX_ALPHABET = "0123456789ABCDEF";

export function createCertificateId(): string {
  const bytes = randomBytes(4);
  const hex = Array.from(bytes, (byte) =>
    HEX_ALPHABET[byte >> 4]! + HEX_ALPHABET[byte & 0x0f]!,
  ).join("");
  return `${hex.slice(0, 4)}-${hex.slice(4)}`;
}

export function normalizeCertificateId(raw: string): string {
  const compact = raw.trim().toUpperCase().replace(/[^0-9A-F]/g, "");
  if (compact.length !== 8) {
    return raw.trim().toUpperCase();
  }
  return `${compact.slice(0, 4)}-${compact.slice(4)}`;
}

export function isValidCertificateId(id: string): boolean {
  return ID_PATTERN.test(id);
}
