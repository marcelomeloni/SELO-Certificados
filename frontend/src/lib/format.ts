const ID_PATTERN = /^[0-9A-F]{4}-[0-9A-F]{4}$/;
const HEX_CHARS = "0123456789ABCDEF";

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

export function createCertificateId(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (byte) =>
    HEX_CHARS[byte >> 4] + HEX_CHARS[byte & 0x0f],
  ).join("");
  return normalizeCertificateId(hex);
}
