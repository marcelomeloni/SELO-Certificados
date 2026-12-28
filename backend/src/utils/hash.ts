import { createHash } from "node:crypto";

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function toHex32(hex: string): `0x${string}` {
  return `0x${hex.replace(/^0x/, "")}` as `0x${string}`;
}
