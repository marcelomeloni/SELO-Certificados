"use client";

import { useState, type FormEvent } from "react";
import { CertificatePreview } from "@/components/certificate-preview";
import { DownloadIcon, SpinnerIcon } from "@/components/icons";
import type { CertificateApi, CertificateRecord } from "@/lib/types";

type GenerateStatus = "idle" | "submitting" | "ready" | "error";

const MAX_NAME_LENGTH = 80;

interface GeneratePanelProps {
  api: CertificateApi;
  onGenerated: (id: string) => void;
  onGoToVerify: () => void;
}

export function GeneratePanel({
  api,
  onGenerated,
  onGoToVerify,
}: GeneratePanelProps) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<GenerateStatus>("idle");
  const [certificate, setCertificate] = useState<CertificateRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  async function generate(candidate: string) {
    setStatus("submitting");
    setError(null);
    try {
      const record = await api.generate(candidate);
      setCertificate(record);
      setStatus("ready");
      onGenerated(record.id);
    } catch {
      setError("Não foi possível registrar. Tente de novo.");
      setStatus("error");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || status === "submitting") {
      return;
    }
    void generate(trimmed);
  }

  async function handleDownload() {
    if (!certificate || downloading) {
      return;
    }
    setDownloading(true);
    setError(null);
    try {
      await api.download(certificate);
    } catch {
      setError("Não foi possível baixar o PDF.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section className="rounded-xl border border-borda bg-cartao p-5">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
        <label htmlFor="certificate-name" className="sr-only">
          Seu nome
        </label>
        <input
          id="certificate-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Seu nome"
          maxLength={MAX_NAME_LENGTH}
          autoComplete="name"
          disabled={status === "submitting"}
          className="h-11 min-w-0 flex-1 rounded-lg border border-borda bg-cartao px-3.5 text-[15px] text-texto placeholder:text-texto-suave/70 focus:border-destaque focus:outline-none focus:ring-2 focus:ring-destaque/15 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={status === "submitting" || !name.trim()}
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-destaque px-5 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-destaque-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
        >
          Gerar
        </button>
      </form>

      {status === "submitting" && (
        <p role="status" className="mt-3 flex items-center gap-2 text-[13px] text-texto-suave">
          <SpinnerIcon className="h-3.5 w-3.5 animate-spin text-destaque" />
          Registrando na blockchain...
        </p>
      )}

      {error && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-texto-suave">
          <span>{error}</span>
          {status === "error" && (
            <button
              type="button"
              onClick={() => void generate(name.trim())}
              className="font-medium text-destaque hover:text-destaque-hover hover:underline"
            >
              Tentar de novo
            </button>
          )}
        </div>
      )}

      {status === "ready" && certificate && (
        <div className="mt-5 border-t border-borda pt-5">
          <CertificatePreview certificate={certificate} />

          <p className="mt-4 font-mono text-[13px] text-texto">
            ID: <span className="font-medium">{certificate.id}</span>
          </p>

          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={downloading}
            className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-destaque bg-cartao px-3 text-[13px] font-medium text-destaque transition-colors duration-150 hover:bg-destaque/5 disabled:opacity-60"
          >
            <DownloadIcon className="h-3.5 w-3.5" />
            Baixar original
          </button>

          <button
            type="button"
            onClick={onGoToVerify}
            className="mt-3 text-[13px] font-medium text-destaque hover:text-destaque-hover hover:underline"
          >
            Ir para verificação
          </button>

          {certificate.demo && (
            <p className="mt-2 text-[11px] text-texto-suave">
              Modo demonstração: PDF e registro simulados no navegador.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
