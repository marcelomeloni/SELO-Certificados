"use client";

import { use, useMemo, useState, type KeyboardEvent } from "react";
import { GeneratePanel } from "@/components/generate-panel";
import { VerifyPanel } from "@/components/verify-panel";
import { createCertificateApi } from "@/lib/api";
import { normalizeCertificateId } from "@/lib/format";

type WorkspaceTab = "gerar" | "verificar";

const TABS: readonly { id: WorkspaceTab; label: string }[] = [
  { id: "gerar", label: "GERAR" },
  { id: "verificar", label: "VERIFICAR" },
];

interface SeloWorkspaceProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export function SeloWorkspace({ searchParams }: SeloWorkspaceProps) {
  const query = use(searchParams);
  const rawQrId = typeof query.id === "string" ? query.id : null;
  const qrId = rawQrId ? normalizeCertificateId(rawQrId) : null;
  const api = useMemo(() => createCertificateApi(), []);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(qrId ? "verificar" : "gerar");
  const [generatedId, setGeneratedId] = useState("");
  const [verifyResetSignal, setVerifyResetSignal] = useState(0);

  function selectTab(nextTab: WorkspaceTab) {
    if (activeTab === "verificar" && nextTab === "gerar") {
      setVerifyResetSignal((count) => count + 1);
    }
    setActiveTab(nextTab);
  }

  function handleGenerated(id: string) {
    setGeneratedId(id);
    selectTab("gerar");
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }
    event.preventDefault();
    const nextTab: WorkspaceTab = activeTab === "gerar" ? "verificar" : "gerar";
    selectTab(nextTab);
    event.currentTarget
      .querySelector<HTMLButtonElement>(`#tab-${nextTab}`)
      ?.focus();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Etapas"
        onKeyDown={handleTabKeyDown}
        className="grid grid-cols-2 rounded-xl border border-borda bg-cartao p-1"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              className={`h-10 rounded-lg text-[13px] font-semibold tracking-[0.12em] transition-colors duration-150 ${
                selected
                  ? "bg-destaque text-white"
                  : "text-texto-suave hover:text-destaque"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id="panel-gerar"
        role="tabpanel"
        aria-labelledby="tab-gerar"
        hidden={activeTab !== "gerar"}
        className="mt-4"
      >
        <GeneratePanel
          api={api}
          onGenerated={handleGenerated}
          onGoToVerify={() => setActiveTab("verificar")}
        />
      </div>

      <div
        id="panel-verificar"
        role="tabpanel"
        aria-labelledby="tab-verificar"
        hidden={activeTab !== "verificar"}
        className="mt-4"
      >
        <VerifyPanel
          api={api}
          generatedId={generatedId}
          qrId={qrId}
          resetSignal={verifyResetSignal}
        />
      </div>
    </div>
  );
}
