<div align="center">

# SELO — Frontend

**Emita e verifique certificados em PDF com prova criptográfica em testnet.**

Interface web em Next.js (App Router), React, TypeScript e Tailwind CSS que permite gerar certificados com ID único e QR Code, baixar o PDF original e conferir autenticidade por ID, por arquivo ou via link `?id=XXXX-XXXX`.

![Next.js 16.5](https://img.shields.io/badge/Next.js-16.5-0F172A?style=flat-square&logo=next.js&logoColor=white)
![React 19](https://img.shields.io/badge/React-19.3-0F172A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

</div>

> [!NOTE]
> Este diretório contém apenas a interface web (pacote privado do monorepo SELO). O contrato inteligente fica em [`../contract/`](../contract/) e a API Express em [`../backend/`](../backend/).

## Início rápido

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. Sem variáveis de ambiente configuradas, o app inicia em **modo demonstração**: gera um PDF-1.4 no navegador, calcula o hash SHA-256 via Web Crypto API e persiste os registros em `localStorage` (`selo.demo.records.v1`).

## O que a interface faz

- **Emissão (`GERAR`)**: recebe um nome (até 80 caracteres), registra o certificado e exibe prévia com ID no formato `XXXX-XXXX`, QR Code apontando para `/?id=XXXX-XXXX`, link para a transação (quando disponível) e download de `selo-<ID>-original.pdf`.
- **Verificação (`VERIFICAR`)**:
  - **Por ID**: consulta se o registro existe na API ou no `localStorage` (`Certificado identificado` ou `Certificado não identificado`).
  - **Por PDF**: calcula/envia o arquivo PDF (aceita arrastar e soltar ou seletor de arquivo) e verifica sem precisar informar o ID.
  - **Por ID + PDF**: quando há um ID válido preenchido, valida se aquele arquivo corresponde exatamente ao registro daquele ID.
  - **Deep link via QR Code**: abrir `/?id=XXXX-XXXX` abre diretamente a aba `VERIFICAR` e já consulta o registro correspondente.
- **Acessibilidade e movimento**: abas navegáveis por setas (`ArrowLeft` / `ArrowRight`), modal de resultado com foco gerenciado e fechamento via `Esc`, e respeito a `prefers-reduced-motion: reduce`.

## Fluxo de execução

```mermaid
flowchart LR
  User["Usuário"] --> UI["SeloWorkspace (GERAR / VERIFICAR)"]
  UI --> Factory["createCertificateApi()"]
  Factory -->|"Sem NEXT_PUBLIC_API_BASE_URL"| Demo["DemoCertificateApi (localStorage + Web Crypto)"]
  Factory -->|"Com NEXT_PUBLIC_API_BASE_URL"| Http["HttpCertificateApi (fetch)"]
  Http --> Backend["backend/ (Express API)"]
```

## Configuração e integração com o backend

Copie `.env.example` para `.env.local` e defina a URL base da API:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
```

> [!IMPORTANT]
> Quando `NEXT_PUBLIC_API_BASE_URL` está vazia ou ausente, o frontend usa automaticamente o modo demonstração no navegador. Certifique-se de configurar `FRONTEND_ORIGIN` no backend (ex.: `http://localhost:3000`) para liberar CORS e gerar o QR Code com a URL pública correta.

### Contrato HTTP esperado

| Método | Rota | Entrada | Resposta |
| --- | --- | --- | --- |
| `POST` | `/certificates` | `{ "name": "Nome" }` (máx. 80 chars) | `201` `CertificatePayload` |
| `GET` | `/certificates/:id` | — | `CertificatePayload` ou `404` |
| `POST` | `/certificates/:id/verify` | `multipart/form-data` (campo `file`, PDF até 10 MB no backend) | `{ "authentic": true \| false, "id"?: "7F3A-92C1" }` (o frontend também trata `404`) |
| `POST` | `/certificates/verify` | `multipart/form-data` (campo `file`, PDF) | `{ "authentic": true \| false, "id"?: "7F3A-92C1" }` |
| `GET` | `originalUrl` | — | Arquivo PDF (`application/pdf`) |

Formato de `CertificatePayload` (compatível com `backend/src/services/certificate-service.ts`):

```json
{
  "id": "7F3A-92C1",
  "name": "Nome",
  "issuedAt": "2026-12-28T12:00:00.000Z",
  "transactionUrl": "https://sepolia.etherscan.io/tx/0x...",
  "originalUrl": "/certificates/7F3A-92C1/pdf"
}
```

- O ID é normalizado para `XXXX-XXXX` (hexadecimal maiúsculo) por `normalizeCertificateId` em [`src/lib/format.ts`](src/lib/format.ts).
- `originalUrl` pode ser uma URL absoluta ou relativa à `NEXT_PUBLIC_API_BASE_URL`.
- Ao abrir `/?id=XXXX-XXXX`, a verificação exibe: *"Certificado registrado na blockchain. Envie o PDF para conferir o conteúdo."*

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento Next.js |
| `npm run build` | Gera o build de produção (`next build`) |
| `npm run start` | Executa o build de produção (`next start`) |
| `npm run lint` | Executa ESLint (`eslint-config-next`) |

## Estrutura de arquivos

```text
frontend/
├── public/                         # Arquivos estáticos
├── src/
│   ├── app/
│   │   ├── globals.css             # Tokens de cor, tipografia e transições do modal
│   │   ├── layout.tsx              # Fontes (DM Sans, Instrument Serif, IBM Plex Mono) e metadados
│   │   └── page.tsx                # Shell da página, seção "Como funciona" e rodapé
│   ├── components/
│   │   ├── selo-workspace.tsx      # Alternância entre abas GERAR e VERIFICAR e leitura de ?id=
│   │   ├── generate-panel.tsx      # Formulário de emissão, prévia e download
│   │   ├── verify-panel.tsx        # Verificação por ID, PDF (drag-and-drop) ou ambos
│   │   ├── certificate-preview.tsx # Cartão de prévia com ID, QR Code e link de transação
│   │   ├── qr-code.tsx             # Renderização SVG do QR Code (pacote qrcode)
│   │   ├── verification-result-modal.tsx # Modal de resultado (autêntico, adulterado, não encontrado, erro)
│   │   └── icons.tsx               # Ícones SVG inline e marca SELO
│   └── lib/
│       ├── api.ts                  # Fábrica createCertificateApi() e cliente HttpCertificateApi
│       ├── demo-certificate.ts     # Modo demonstração (PDF-1.4, SHA-256 e localStorage)
│       ├── format.ts               # Geração, validação e normalização de IDs XXXX-XXXX
│       ├── messages.ts             # Mensagens de status da verificação
│       ├── site.ts                 # Nome do autor, links externos e URL do explorer
│       └── types.ts                # Tipos TypeScript do contrato CertificateApi
├── .env.example                    # Modelo com NEXT_PUBLIC_API_BASE_URL=
├── next.config.ts                  # cacheComponents, partialPrefetching e loader Turbopack CSS
└── AGENTS.md                       # Regras geradas pelo Next.js para agentes de código
```

## Personalização rápida

- **Paleta e tokens**: definidos em [`src/app/globals.css`](src/app/globals.css) — fundo `#f8fafc`, cartões `#ffffff`, texto `#0f172a`, texto suave `#475569`, bordas `#e2e8f0`, destaque índigo `#4f46e5` (hover `#4338ca`). Verde (`#15803d`) e vermelho (`#b91c1c`) são reservados exclusivamente ao resultado da verificação.
- **Tipografia**: `DM Sans` (UI), `Instrument Serif` (marca/título do certificado) e `IBM Plex Mono` (IDs e hashes), carregadas via `next/font/google` em [`src/app/layout.tsx`](src/app/layout.tsx).
- **Autor e links**: `AUTHOR_NAME`, `AUTHOR_LINKEDIN_URL`, `GITHUB_URL` e `TESTNET_EXPLORER_URL` em [`src/lib/site.ts`](src/lib/site.ts).

## Notas para agentes e automação

O arquivo [`AGENTS.md`](AGENTS.md) contém avisos e convenções gerados automaticamente pelo `next dev` sobre a versão do Next.js instalada neste diretório (`16.5.3`). Consulte-o antes de alterar código com APIs do framework.
