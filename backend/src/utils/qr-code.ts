import QRCode from "qrcode";

const QUIET_ZONE = 2;

export function renderQrSvg(value: string): string {
  const modules = QRCode.create(value, { errorCorrectionLevel: "M" }).modules;
  const size = modules.size + QUIET_ZONE * 2;
  const path = buildModulePath(modules.data, modules.size);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="56" height="56" shape-rendering="crispEdges" role="img" aria-label="QR Code do certificado"><path d="${path}" fill="#4F46E5" transform="translate(${QUIET_ZONE} ${QUIET_ZONE})"/></svg>`;
}

function buildModulePath(data: Uint8Array, size: number): string {
  const commands: string[] = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (data[row * size + col]) {
        commands.push(`M${col} ${row}h1v1h-1z`);
      }
    }
  }
  return commands.join("");
}
