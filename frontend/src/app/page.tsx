import { Suspense } from "react";
import { GitHubIcon, SealMark } from "@/components/icons";
import { SeloWorkspace } from "@/components/selo-workspace";
import {
  AUTHOR_LINKEDIN_URL,
  AUTHOR_NAME,
  GITHUB_URL,
} from "@/lib/site";

const STEPS = [
  {
    number: "01",
    title: "Gere o certificado",
    description:
      "Você informa um nome e o SELO cria o PDF com ID único e QR Code.",
  },
  {
    number: "02",
    title: "Registre o hash",
    description:
      "A impressão digital do arquivo (SHA-256) é gravada na blockchain. Só ID e hash — o nome nunca vai pra rede.",
  },
  {
    number: "03",
    title: "Verifique quando quiser",
    description:
      "Envie o PDF para conferir o conteúdo, ou consulte só o ID para confirmar o registro.",
  },
] as const;

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col px-5">
      <header className="flex h-16 items-center justify-between border-b border-borda">
        <div className="flex items-center gap-2">
          <SealMark className="h-5 w-5 text-destaque" />
          <span className="font-serif text-[26px] leading-none text-texto">SELO</span>
        </div>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[13px] text-texto-suave transition-colors duration-150 hover:text-destaque"
        >
          <GitHubIcon className="h-4 w-4" />
          GitHub ↗
        </a>
      </header>

      <main className="flex-1 pb-10">
        <div className="pt-9 pb-7">
          <h1 className="text-[27px] font-semibold leading-[1.2] tracking-tight text-texto">
            Emita e verifique certificados com prova criptográfica.
          </h1>
          <p className="mt-2 text-[14px] text-texto-suave">Demonstração em testnet.</p>
        </div>

        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="h-[148px] rounded-xl border border-borda bg-cartao"
            />
          }
        >
          <SeloWorkspace searchParams={searchParams} />
        </Suspense>

        <section className="mt-8 border-t border-borda pt-5">
          <h2 className="text-[14px] font-semibold text-texto">Como funciona</h2>
          <p className="mt-1.5 text-[13px] leading-6 text-texto-suave">
            Três passos, sem cadastro. Qualquer pessoa pode conferir.
          </p>

          <ol className="mt-4 space-y-5 border-l border-borda pl-4">
            {STEPS.map((step) => (
              <li key={step.number} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[20px] top-[7px] h-[9px] w-[9px] border border-destaque bg-fundo"
                />
                <h3 className="text-[13px] font-medium text-texto">
                  <span className="font-mono text-[11px] text-destaque">
                    {step.number}
                  </span>
                  <span className="ml-2.5">{step.title}</span>
                </h3>
                <p className="mt-1 text-[13px] leading-6 text-texto-suave">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>

          <p className="mt-5 text-[12px] leading-6 text-texto-suave">
            <strong className="font-medium text-texto">Não precisa confiar no SELO:</strong>{" "}
            a prova está na blockchain pública e pode ser conferida por qualquer pessoa.
          </p>
        </section>
      </main>

      <footer className="border-t border-borda py-5 text-[13px] text-texto-suave">
        Feito por {AUTHOR_NAME} ·{" "}
        <a
          href={AUTHOR_LINKEDIN_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-destaque hover:underline"
        >
          LinkedIn
        </a>{" "}
        ·{" "}
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-destaque hover:underline"
        >
          GitHub
        </a>
      </footer>
    </div>
  );
}
