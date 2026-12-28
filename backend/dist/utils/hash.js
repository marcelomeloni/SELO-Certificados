import { createHash } from "node:crypto";
export function sha256Hex(bytes) {
    return createHash("sha256").update(bytes).digest("hex");
}
export function toHex32(hex) {
    return `0x${hex.replace(/^0x/, "")}`;
}
