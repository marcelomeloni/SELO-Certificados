"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { SpinnerIcon, UploadIcon } from "@/components/icons";
import {
  VerificationResultModal,
  type VerificationDialogResult,
  type VerificationKind,
} from "@/components/verification-result-modal";
import { sha256Hex } from "@/lib/demo-certificate";
import { isValidCertificateId, normalizeCertificateId } from "@/lib/format";
import {
  AUTHENTIC_MESSAGE,
  AUTHENTIC_WITH_ID_MESSAGE,
  ERROR_MESSAGE,
  NOT_FOUND_MESSAGE,
  PDF_NOT_FOUND_MESSAGE,
  REGISTERED_MESSAGE,
  TAMPERED_MESSAGE,
} from "@/lib/messages";
import type { CertificateApi, CertificateRecord } from "@/lib/types";

const CLOSE_DURATION_MS = 180;

interface VerifyPanelProps {
  api: CertificateApi;
  generatedId: string;
  qrId: string | null;
  resetSignal: number;
}

export function VerifyPanel({
  api,
  generatedId,
  qrId,
  resetSignal,
}: VerifyPanelProps) {
  const [syncedGeneratedId, setSyncedGeneratedId] = useState(generatedId);
  const [syncedResetSignal, setSyncedResetSignal] = useState(resetSignal);
  const [id, setId] = useState(generatedId || qrId || "");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(Boolean(qrId && !generatedId));
  const [result, setResult] = useState<VerificationDialogResult | null>(null);
  const [closing, setClosing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openResult = useCallback(
    (next: VerificationDialogResult) => {
      clearCloseTimer();
      triggerRef.current = document.activeElement as HTMLElement | null;
      setClosing(false);
      setResult(next);
    },
    [clearCloseTimer],
  );

  const dismissResult = useCallback(
    (focusSelector?: string) => {
      clearCloseTimer();
      setClosing(true);
      closeTimerRef.current = setTimeout(() => {
        setResult(null);
        setClosing(false);
        closeTimerRef.current = null;
        const target = focusSelector
          ? document.querySelector<HTMLElement>(focusSelector)
          : triggerRef.current;
        target?.focus();
        triggerRef.current = null;
      }, CLOSE_DURATION_MS);
    },
    [clearCloseTimer],
  );

  if (generatedId !== syncedGeneratedId) {
    setSyncedGeneratedId(generatedId);
    setId(generatedId);
    setFile(null);
    setBusy(false);
    setResult(null);
    setClosing(false);
  }

  if (resetSignal !== syncedResetSignal) {
    setSyncedResetSignal(resetSignal);
    setResult(null);
    setClosing(false);
  }

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer, generatedId, resetSignal]);

  useEffect(() => {
    if (!qrId || generatedId) {
      return;
    }
    let cancelled = false;
    api
      .lookupRegistry(qrId)
      .then((lookup) => {
        if (cancelled) {
          return;
        }
        setBusy(false);
        openResult({
          kind: lookup.status === "registered" ? "identified" : "not-found",
          source: "id",
          message: lookup.status === "registered" ? REGISTERED_MESSAGE : NOT_FOUND_MESSAGE,
          id: qrId,
          record: lookup.record,
        });
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setBusy(false);
        openResult({
          kind: "error",
          source: "id",
          message: ERROR_MESSAGE,
          id: qrId,
          record: null,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [api, generatedId, openResult, qrId]);

  async function handleCheckId() {
    const normalized = normalizeCertificateId(id);
    if (!isValidCertificateId(normalized)) {
      openResult({
        kind: "not-found",
        source: "id",
        message: NOT_FOUND_MESSAGE,
        id: normalized || undefined,
        record: null,
      });
      return;
    }
    setBusy(true);
    try {
      const lookup = await api.lookupRegistry(normalized);
      openResult({
        kind: lookup.status === "registered" ? "identified" : "not-found",
        source: "id",
        message: lookup.status === "registered" ? REGISTERED_MESSAGE : NOT_FOUND_MESSAGE,
        id: normalized,
        record: lookup.record,
      });
    } catch {
      openResult({
        kind: "error",
        source: "id",
        message: ERROR_MESSAGE,
        id: normalized,
        record: null,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleFile(candidate: File) {
    setFile(candidate);
    if (!isPdf(candidate)) {
      openResult({
        kind: "error",
        source: "pdf",
        message: "Envie um arquivo PDF.",
        fileName: candidate.name,
        record: null,
      });
      return;
    }
    setBusy(true);
    try {
      const normalized = normalizeCertificateId(id);
      const hasValidId = isValidCertificateId(normalized);
      const [outcome, pdfHash] = await Promise.all([
        hasValidId
          ? api.verify(normalized, candidate)
          : api.verifyByPdf(candidate),
        hashFile(candidate),
      ]);

      if (outcome.authentic) {
        const resolvedId = outcome.id ?? (hasValidId ? normalized : undefined);
        const record = resolvedId ? await loadRecord(api, resolvedId) : null;
        openResult({
          kind: "authentic",
          source: hasValidId ? "id" : "pdf",
          message: hasValidId ? AUTHENTIC_WITH_ID_MESSAGE : AUTHENTIC_MESSAGE,
          id: resolvedId,
          record,
          pdfHash: record ? undefined : pdfHash,
        });
        return;
      }

      if (hasValidId) {
        openResult({
          kind: "tampered",
          source: "id",
          message: TAMPERED_MESSAGE,
          id: normalized,
          fileName: candidate.name,
          record: null,
        });
        return;
      }

      openResult({
        kind: "not-found",
        source: "pdf",
        message: PDF_NOT_FOUND_MESSAGE,
        fileName: candidate.name,
        pdfHash,
        record: null,
      });
    } catch {
      openResult({
        kind: "error",
        source: "pdf",
        message: ERROR_MESSAGE,
        fileName: candidate.name,
        record: null,
      });
    } finally {
      setBusy(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = "";
    if (selected) {
      void handleFile(selected);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped && !busy) {
      void handleFile(dropped);
    }
  }

  function handleAction() {
    if (!result) {
      return;
    }
    const kind: VerificationKind = result.kind;
    if (kind === "identified") {
      setFile(null);
      dismissResult("#pdf-file");
      return;
    }
    if (kind === "authentic") {
      setId("");
      setFile(null);
      dismissResult("#certificate-id");
      return;
    }
    dismissResult(result.source === "id" ? "#certificate-id" : "#pdf-file");
  }

  const hasValidId = isValidCertificateId(normalizeCertificateId(id));

  return (
    <section className="rounded-xl border border-borda bg-cartao p-5">
      <div>
        <label htmlFor="certificate-id" className="block text-[12px] text-texto-suave">
          Verificar pelo ID
        </label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <input
            id="certificate-id"
            type="text"
            value={id}
            onChange={(event) => setId(event.target.value.toUpperCase())}
            placeholder="7F3A-92C1"
            spellCheck={false}
            autoComplete="off"
            className="h-11 min-w-0 flex-1 rounded-lg border border-borda bg-cartao px-3.5 font-mono text-[14px] uppercase text-texto placeholder:text-texto-suave/60 focus:border-destaque focus:outline-none focus:ring-2 focus:ring-destaque/15"
          />
          <button
            type="button"
            onClick={() => void handleCheckId()}
            disabled={busy || !hasValidId}
            className="h-11 shrink-0 rounded-lg border border-destaque bg-cartao px-4 text-[13px] font-medium text-destaque transition-colors duration-150 hover:bg-destaque/5 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-55"
          >
            Verificar ID
          </button>
        </div>
        <p className="mt-2 text-[12px] text-texto-suave">
          Confirma que o certificado foi registrado na blockchain.
        </p>
      </div>

      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-borda" />
        <span className="text-[11px] uppercase tracking-widest text-texto-suave">ou</span>
        <span className="h-px flex-1 bg-borda" />
      </div>

      <div>
        <p className="text-[12px] text-texto-suave">
          Verificar pelo PDF{" "}
          {hasValidId && (
            <span className="text-texto-suave/70">(junto com o ID acima)</span>
          )}
        </p>
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!busy) {
              setDragging(true);
            }
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`mt-1.5 rounded-xl border border-dashed px-4 py-7 text-center transition-colors duration-150 focus-within:ring-2 focus-within:ring-destaque/30 ${
            dragging ? "border-destaque bg-destaque/5" : "border-borda bg-fundo/60"
          }`}
        >
          <input
            id="pdf-file"
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            disabled={busy}
            className="sr-only"
          />
          <label htmlFor="pdf-file" className="block cursor-pointer">
            <UploadIcon
              className={`mx-auto h-6 w-6 ${dragging ? "text-destaque" : "text-texto-suave"}`}
            />
            <span className="mt-3 block text-[14px] font-medium text-texto">
              Arraste o PDF aqui
            </span>
            <span className="mt-1 block text-[13px] text-destaque hover:text-destaque-hover">
              ou escolha um arquivo
            </span>
          </label>
          {file && (
            <p className="mt-3 truncate font-mono text-[11px] text-texto-suave">
              {file.name}
            </p>
          )}
        </div>
      </div>

      {busy && !result && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-center gap-2.5 rounded-lg border border-borda bg-fundo px-3.5 py-3 text-[13px] text-texto-suave"
        >
          <SpinnerIcon className="h-4 w-4 shrink-0 animate-spin text-destaque" />
          Verificando…
        </div>
      )}

      {result && (
        <VerificationResultModal
          result={result}
          closing={closing}
          actionLabel={actionLabelFor(result.kind)}
          onAction={handleAction}
          onClose={() => dismissResult()}
        />
      )}
    </section>
  );
}

function actionLabelFor(kind: VerificationKind): string {
  switch (kind) {
    case "identified":
      return "Conferir PDF";
    case "authentic":
      return "Verificar outro";
    default:
      return "Tentar novamente";
  }
}

async function loadRecord(
  api: CertificateApi,
  id: string,
): Promise<CertificateRecord | null> {
  try {
    return await api.findById(id);
  } catch {
    return null;
  }
}

async function hashFile(file: File): Promise<string | undefined> {
  try {
    return await sha256Hex(new Uint8Array(await file.arrayBuffer()));
  } catch {
    return undefined;
  }
}

function isPdf(file: File): boolean {
  return (
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
  );
}
