import QRCode from "qrcode";
import { useMemo } from "react";

const QUIET_ZONE = 2;

interface QrCodeProps {
  value: string;
}

export function QrCode({ value }: QrCodeProps) {
  const modules = useMemo(
    () => QRCode.create(value, { errorCorrectionLevel: "M" }).modules,
    [value],
  );
  const size = modules.size + QUIET_ZONE * 2;
  const path = buildModulePath(modules.data, modules.size);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="h-full w-full"
      role="img"
      aria-label="QR Code do certificado"
      shapeRendering="crispEdges"
    >
      <path d={path} fill="#4F46E5" transform={`translate(${QUIET_ZONE} ${QUIET_ZONE})`} />
    </svg>
  );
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
