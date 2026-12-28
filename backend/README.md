# SELO — Backend

API Express (TypeScript / ESM) que gera certificados em PDF com QR Code, calcula o hash SHA-256 dos bytes exatos do arquivo, persiste metadados localmente e, opcionalmente, registra e consulta provas on-chain via contrato [`SeloRegistry`](../contract/).

![Node.js ESM](https://img.shields.io/badge/Node.js-ESM-339933?style=flat-square&logo=node.js&logoColor=white)
![Express 5](https://img.shields.io/badge/Express-5.2-0F172A?style=flat-square&logo=express&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)
![viem 2](https://img.shields.io/badge/viem-2.44-0F172A?style=flat-square)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-0F172A?style=flat-square&logo=vercel&logoColor=white)

> [!NOTE]
> Este diretório é um pacote privado do monorepo SELO. A interface web fica em [`../frontend/`](../frontend/) e o contrato inteligente em [`../contract/`](../contract/).

## Início rápido

```bash
npm install
cp .env.example .env
npm run dev
```

A API sobe em `http://localhost:4000` (ou no valor de `PORT`). Sem as variáveis de blockchain (`RPC_URL`, `REGISTRY_ADDRESS`, `ISSUER_PRIVATE_KEY`), ela funciona em **modo local** — gera PDFs, salva em `data/` e verifica pelo hash armazenado em `data/certificates.json`.

Teste rápido:

```bash
# 1. Health check (mostra se o registro on-chain está ativo)
curl http://localhost:4000/health

# 2. Gerar certificado
curl -X POST http://localhost:4000/certificates \
  -H "Content-Type: application/json" \
  -d '{"name":"Marcelo Meloni"}'

# 3. Verificar apenas pelo PDF (substitua pelo caminho do arquivo baixado)
curl -X POST http://localhost:4000/certificates/verify \
  -F "file=@selo-7F3A-92C1-original.pdf"
```

> [!IMPORTANT]
> No Windows, a renderização de PDF usa o Microsoft Edge instalado (detectado automaticamente nos caminhos padrão de `Program Files`). Se estiver em outro caminho, defina `BROWSER_EXECUTABLE_PATH` no `.env`. No Linux/serverless, a API usa automaticamente o `@sparticuz/chromium` embutido.

## Como funciona

```mermaid
flowchart LR
  Client["frontend/ ou cliente HTTP"] --> Express["Express 5 (src/app.ts)"]
  Express --> Service["CertificateService"]
  Service --> Renderer["PdfRenderer (Puppeteer + HTML/fontes embutidas)"]
  Service --> Store["CertificateStore (data/certificates.json + pdfs/)"]
  Service -.->|"Opcional (se configurado)"| Chain["OnChainRegistry (viem -> SeloRegistry)"]
```

- **Geração**: cria ID único `XXXX-XXXX`, renderiza o HTML ([`src/templates/certificate.html`](src/templates/certificate.html)) com fontes WOFF2 embutidas em base64 e QR Code SVG apontando para `<FRONTEND_ORIGIN>/?id=<ID>`, exporta o PDF A4, calcula o SHA-256 e salva o arquivo e os metadados. Quando o registro on-chain está ativo, chama `register(id, pdfHash)` e aguarda a confirmação da transação antes de responder.
- **Verificação por ID ou por PDF**: confere o SHA-256 dos bytes recebidos contra o registro local e, quando não encontrado localmente (e se o contrato estiver configurado), consulta `pdfHashById` / `verifyByPdfHash` on-chain.
- **Privacidade**: apenas o ID e o hash SHA-256 são enviados ao contrato; o nome do titular permanece apenas no PDF e no armazenamento local.

## Endpoints HTTP

| Método | Rota | Entrada | Resposta |
| --- | --- | --- | --- |
| `GET` | `/health` | — | `200` `{ "ok": true, "onChain": true \| false }` |
| `POST` | `/certificates` | JSON `{ "name": "Nome" }` (1–80 chars, limite `16kb`) | `201` `CertificateRecord` ou `400` |
| `GET` | `/certificates/:id` | — | `200` `CertificateRecord` ou `404` |
| `GET` | `/certificates/:id/pdf` | — | `200` `application/pdf` (`inline`) ou `404` |
| `POST` | `/certificates/:id/verify` | `multipart/form-data`, campo `file` (máx. `10 MB`) | `200` `VerificationOutcome` ou `400` |
| `POST` | `/certificates/verify` | `multipart/form-data`, campo `file` (máx. `10 MB`) | `200` `VerificationOutcome` ou `400` |

### Formatos de resposta

`CertificateRecord`:

```json
{
  "id": "7F3A-92C1",
  "name": "Nome",
  "issuedAt": "2026-12-28T12:00:00.000Z",
  "transactionUrl": "https://sepolia.etherscan.io/tx/0x...",
  "originalUrl": "/certificates/7F3A-92C1/pdf"
}
```

- Se o registro estiver apenas on-chain (ausente no `certificates.json` local), `GET /certificates/:id` retorna `name`, `issuedAt` e `transactionUrl` vazios.
- Quando o modo on-chain está desativado, `transactionUrl` é `""`.

`VerificationOutcome`:

```json
{
  "authentic": true,
  "message": "Arquivo autêntico",
  "id": "7F3A-92C1"
}
```

Mensagens possíveis ([`src/utils/messages.ts`](src/utils/messages.ts)): `"Arquivo autêntico"`, `"Arquivo não confere"` e `"Nenhum certificado com este ID"`. Quando o upload está ausente, as rotas de verificação retornam `400` com `"Envie um arquivo PDF."`.

Erros internos retornam `500` com `{ "message": "Não foi possível concluir a operação." }`.

## Variáveis de ambiente

Baseadas em [`.env.example`](.env.example) e validadas em [`src/config/app-config.ts`](src/config/app-config.ts):

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `PORT` | `4000` | Porta HTTP do servidor local |
| `FRONTEND_ORIGIN` | `http://localhost:3000` | Origem permitida no CORS e URL base usada no QR Code do certificado (barra final removida) |
| `BROWSER_EXECUTABLE_PATH` | auto (Edge no Windows) | Caminho do executável Chromium/Edge em dev local; ignorado no Linux/Vercel |
| `DATA_DIR` | `data` (ou `/tmp/data` se `VERCEL` estiver definida) | Diretório onde ficam `certificates.json` e `pdfs/` |
| `RPC_URL` | — | *(Opcional)* Endpoint RPC da rede onde o `SeloRegistry` está publicado |
| `REGISTRY_ADDRESS` | — | *(Opcional)* Endereço do contrato `0x...` (40 chars hex) |
| `ISSUER_PRIVATE_KEY` | — | *(Opcional)* Chave privada `0x...` (64 chars hex) da carteira `owner` do contrato |
| `EXPLORER_TX_BASE_URL` | `https://sepolia.etherscan.io/tx/` | Prefixo usado para montar `transactionUrl` a partir do hash da transação |

> [!WARNING]
> O registro on-chain só é ativado quando **todas** as três variáveis (`RPC_URL`, `REGISTRY_ADDRESS` e `ISSUER_PRIVATE_KEY`) estão preenchidas e válidas. Nunca versione `.env` nem exponha `ISSUER_PRIVATE_KEY`.

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Sobe `src/server.ts` com `tsx --watch` e carrega `.env` via `--env-file-if-exists=.env` |
| `npm run build` | Compila TypeScript para `dist/` e copia `certificate.html` + fontes (`scripts/copy-assets.mjs`) |
| `npm run start` | Executa `dist/server.js` carregando `.env` via `--env-file-if-exists=.env` |
| `npm run typecheck` | Checa tipos sem emitir arquivos (`tsc --noEmit`) |
| `npm test` | Roda os testes unitários (`tsx --test src/**/*.test.ts`) |

Pré-requisito: Node.js com suporte a `--env-file-if-exists` (o projeto usa `@types/node` `^24`).

Os testes cobrem o ciclo completo de geração, consulta e verificação por ID e por PDF (com renderer simulado e diretório temporário) em [`src/services/certificate-service.test.ts`](src/services/certificate-service.test.ts) e a substituição de placeholders do template HTML em [`src/templates/certificate-template.test.ts`](src/templates/certificate-template.test.ts).

## Deploy na Vercel

O projeto já inclui [`vercel.json`](vercel.json) e o entrypoint serverless [`api/index.ts`](api/index.ts) (que reexporta `src/vercel-app.ts`):

- Todas as rotas são reescritas para `/api` (`"rewrites": [{ "source": "/(.*)", "destination": "/api" }]`).
- A função é configurada com `maxDuration: 60`, `memory: 1024` e `includeFiles` para fontes `.woff2`, `certificate.html` e `src/abi/*.json`.
- Configure `FRONTEND_ORIGIN` (URL pública do frontend) e, se usar blockchain, `RPC_URL`, `REGISTRY_ADDRESS`, `ISSUER_PRIVATE_KEY` e `EXPLORER_TX_BASE_URL` no painel da Vercel.

> [!CAUTION]
> Em ambiente serverless (`VERCEL` definida), sem `DATA_DIR` customizado, os PDFs e `certificates.json` ficam em `/tmp/data`, que é **efêmero**. Sem o registro on-chain ativo, dados gravados entre execuções podem ser perdidos; mesmo com on-chain ativo, a cópia do PDF (`GET /certificates/:id/pdf`) depende do armazenamento local persistido.

## Estrutura de arquivos

```text
backend/
├── api/
│   └── index.ts                    # Entrypoint serverless da Vercel
├── assets/fonts/                   # Fontes WOFF2 embutidas em base64 no PDF
├── scripts/
│   ├── copy-assets.mjs             # Copia template HTML e fontes para dist/
│   └── derive-issuer-key.mjs       # Utilitário local para derivar ISSUER_PRIVATE_KEY via MNEMONIC
├── src/
│   ├── abi/SeloRegistry.json       # ABI consumida pelo viem
│   ├── config/app-config.ts        # Leitura e validação das variáveis de ambiente
│   ├── controllers/                # Handlers Express (validação de entrada e respostas HTTP)
│   ├── routes/                     # Definição das rotas e upload multer (memória, 10 MB)
│   ├── services/
│   │   ├── certificate-service.ts  # Orquestração: ID, PDF, SHA-256, store e registry
│   │   ├── certificate-store.ts    # Persistência em certificates.json + pdfs/
│   │   ├── on-chain-registry.ts    # Cliente viem para o contrato SeloRegistry
│   │   └── pdf-renderer.ts         # Puppeteer Core (Edge local / @sparticuz/chromium)
│   ├── templates/                  # Template HTML do certificado + renderização
│   ├── utils/                      # ID XXXX-XXXX, SHA-256, QR Code SVG e mensagens
│   ├── app.ts                      # Fábrica createApp() (CORS, JSON, /health, rotas, erros)
│   ├── server.ts                   # Servidor HTTP local com shutdown gracioso
│   ├── types.ts                    # Interfaces compartilhadas
│   └── vercel-app.ts               # Instância Express exportada para a Vercel
├── .env.example                    # Modelo das variáveis de ambiente
├── tsconfig.json                   # Config TypeScript (ES2022 / NodeNext / strict)
└── vercel.json                     # Rewrites e empacotamento da função serverless
```

## Integração com frontend e contrato

- **Com o frontend**: defina `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000` em `frontend/.env.local` e mantenha `FRONTEND_ORIGIN=http://localhost:3000` neste `.env`.
- **Com o contrato**: o ABI em `src/abi/SeloRegistry.json` corresponde ao contrato em [`../contract/`](../contract/). Após o deploy, copie o endereço do contrato para `REGISTRY_ADDRESS` (e não `CONTRACT_ADDRESS`).
