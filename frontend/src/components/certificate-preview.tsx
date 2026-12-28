import { QrCode } from "@/components/qr-code";
import { SealMark } from "@/components/icons";
import type { CertificateRecord } from "@/lib/types";

interface CertificatePreviewProps {
  certificate: CertificateRecord;
}

export function CertificatePreview({ certificate }: CertificatePreviewProps) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const qrValue = `${origin}/?id=${certificate.id}`;

  return (
    <div className="rounded-lg border border-destaque bg-cartao p-[5px]">
      <div className="border border-destaque/25 px-5 py-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <SealMark className="h-6 w-6 text-destaque" />
            <span className="font-serif text-[26px] leading-none text-texto">SELO</span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-destaque">
            Testnet
          </span>
        </div>

        <div className="mt-6 border-t border-borda pt-5">
          <p className="text-[11px] text-texto-suave">Certificado de demonstração</p>
          <p className="mt-1.5 break-words font-serif text-[30px] leading-tight text-texto">
            {certificate.name}
          </p>
        </div>

        <div className="mt-6 flex items-end justify-between gap-4 border-t border-borda pt-4">
          <div>
            <p className="text-[11px] text-texto-suave">Registro</p>
            <p className="mt-0.5 font-mono text-[13px] text-texto">{certificate.id}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <div className="h-14 w-14">
              <QrCode value={qrValue} />
            </div>
            <a
              href={certificate.transactionUrl || qrValue}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-medium text-destaque hover:text-destaque-hover hover:underline"
            >
              {certificate.transactionUrl ? "Ver transação ↗" : "Verificar no site ↗"}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
