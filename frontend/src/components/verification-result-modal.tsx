"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { CheckIcon, CrossIcon } from "@/components/icons";
import type { CertificateRecord } from "@/lib/types";

export type VerificationKind =
  | "identified"
  | "authentic"
  | "not-found"
  | "tampered"
  | "error";

export interface VerificationDialogResult {
  kind: VerificationKind;
  source: "id" | "pdf";
  message: string;
  id?: string;
  fileName?: string;
  pdfHash?: string;
  record: CertificateRecord | null;
}

interface VerificationResultModalProps {
  result: VerificationDialogResult;
  closing: boolean;
  actionLabel: string;
  onAction: () => void;
  onClose: () => void;
}

export function VerificationResultModal({
  result,
  closing,
  actionLabel,
  onAction,
  onClose,
}: VerificationResultModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  const positive = result.kind === "identified" || result.kind === "authentic";

  return (
    <div
      onClick={handleBackdropClick}
      data-closing={closing || undefined}
      className="verification-backdrop fixed inset-0 z-50 flex items-center justify-center bg-texto/30 px-5 backdrop-blur-[2px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="verification-dialog-title"
        aria-describedby="verification-dialog-message"
        data-closing={closing || undefined}
        className="verification-dialog w-full max-w-[380px] rounded-xl border border-borda bg-cartao p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
              positive
                ? "border-sucesso/25 bg-sucesso/5 text-sucesso"
                : "border-erro/25 bg-erro/5 text-erro"
            }`}
          >
            {positive ? (
              <CheckIcon className="h-5 w-5" />
            ) : (
              <CrossIcon className="h-5 w-5" />
            )}
          </span>
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="-mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-lg text-[20px] leading-none text-texto-suave transition-colors duration-150 hover:bg-fundo hover:text-texto active:scale-[0.97]"
          >
            ×
          </button>
        </div>

        <h2
          id="verification-dialog-title"
          className="mt-4 text-[18px] font-semibold tracking-tight text-texto"
        >
          {titleFor(result.kind)}
        </h2>
        <p
          id="verification-dialog-message"
          className="mt-1.5 text-[13px] leading-6 text-texto-suave"
        >
          {result.message}
        </p>

        {result.record || result.id || result.pdfHash || result.fileName ? (
          <dl className="mt-4 space-y-2 border-t border-borda pt-4 text-[12px]">
            {result.record ? (
              <>
                <Detail label="ID" value={result.record.id} mono />
                {result.record.name && <Detail label="Nome" value={result.record.name} />}
                {result.record.issuedAt && (
                  <Detail label="Emitido em" value={formatDate(result.record.issuedAt)} />
                )}
                {result.record.transactionUrl && (
                  <div className="pt-0.5">
                    <a
                      href={result.record.transactionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-destaque hover:text-destaque-hover hover:underline"
                    >
                      Ver transação ↗
                    </a>
                  </div>
                )}
              </>
            ) : (
              <>
                {result.id && <Detail label="ID" value={result.id} mono />}
                {result.pdfHash && (
                  <Detail label="Hash SHA-256" value={shortenHash(result.pdfHash)} mono />
                )}
                {result.fileName && <Detail label="Arquivo" value={result.fileName} />}
              </>
            )}
          </dl>
        ) : null}

        <button
          type="button"
          onClick={onAction}
          className="mt-5 h-11 w-full rounded-lg bg-destaque text-[13px] font-medium text-white transition-[transform,background-color] duration-150 hover:bg-destaque-hover active:scale-[0.97]"
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex gap-1.5 text-texto-suave">
      <dt className="shrink-0">{label}:</dt>
      <dd className={`min-w-0 break-words text-texto ${mono ? "font-mono" : ""}`}>
        {value}
      </dd>
    </div>
  );
}

function titleFor(kind: VerificationKind): string {
  switch (kind) {
    case "identified":
      return "Certificado identificado";
    case "authentic":
      return "Certificado autêntico";
    case "not-found":
      return "Certificado não identificado";
    case "tampered":
      return "Arquivo não confere";
    case "error":
      return "Não foi possível verificar";
  }
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("pt-BR");
}

function shortenHash(hash: string): string {
  return `${hash.slice(0, 12)}…${hash.slice(-8)}`;
}
