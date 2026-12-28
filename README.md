<div align="center">

# SELO

**Emita e verifique certificados em PDF com prova criptográfica em testnet.**

Monorepo de demonstração composto por interface web em Next.js, API Express para geração de PDF/SHA-256 e contrato inteligente Solidity para registro imutável e verificação pública de autenticidade.

![Next.js 16.5](https://img.shields.io/badge/Next.js-16.5-0F172A?style=flat-square&logo=next.js&logoColor=white)
![Express 5](https://img.shields.io/badge/Express-5.2-0F172A?style=flat-square&logo=express&logoColor=white)
![Solidity 0.9.0](https://img.shields.io/badge/Solidity-0.9.0-363636?style=flat-square&logo=solidity&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)

</div>

## Como funciona

1. **Gere o certificado**: informe um nome e o SELO gera um PDF com ID único (`XXXX-XXXX`) e QR Code apontando para `/?id=XXXX-XXXX`.
2. **Registre o hash**: a impressão digital do arquivo (SHA-256 dos bytes exatos do PDF) é salva localmente e, quando configurado, gravada no contrato `SeloRegistry`. **Apenas ID e hash vão para a rede** — o nome nunca fica on-chain.
3. **Verifique quando quiser**: consulte só o ID para confirmar o registro, envie o PDF para checar integridade sem saber o ID, ou combine os dois.

```mermaid
flowchart LR
  User["Usuário / QR Code"] --> FE["frontend/ (Next.js)"]
  FE -->|"Modo demo (sem API)"| Local["localStorage + Web Crypto"]
  FE -->|"NEXT_PUBLIC_API_BASE_URL"| BE["backend/ (Express + Puppeteer)"]
  BE --> Store["data/ (certificates.json + PDFs)"]
  BE -.->|"Opcional (viem)"| SC["contract/ (SeloRegistry)"]
```

## Projetos neste repositório

| Pasta | Papel | Stack principal | Documentação |
| --- | --- | --- | --- |
| [`frontend/`](frontend/) | Interface web com abas `GERAR` e `VERIFICAR`, QR Code e modo demonstração no navegador | Next.js 16.5, React 19.3, TypeScript, Tailwind CSS 4.3 | [frontend/README.md](frontend/README.md) |
| [`backend/`](backend/) | API HTTP que renderiza PDFs A4, calcula SHA-256, persiste registros e integra com o contrato | Express 5.2, TypeScript ESM, Puppeteer Core, viem 2.44 | [backend/README.md](backend/README.md) |
| [`contract/`](contract/) | Contrato `SeloRegistry` com registro único `id ↔ pdfHash`, escrita `onlyOwner` e leitura pública | Solidity 0.9.0, Foundry (EVM Cancun, MIT) | [contract/README.md](contract/README.md) |

## Rodar localmente

Escolha o nível de integração que precisa:

### 1. Só interface (modo demonstração — caminho mais rápido)

Sem configurar backend ou variáveis de ambiente, o frontend gera PDFs e valida hashes diretamente no navegador (`localStorage`):

```bash
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:3000`.

### 2. Frontend + Backend (modo local completo)

Em um terminal, suba a API (`http://localhost:4000`):

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Em outro terminal, aponte o frontend para a API:

```bash
cd frontend
npm install
cp .env.example .env.local
# defina NEXT_PUBLIC_API_BASE_URL=http://localhost:4000 em .env.local
npm run dev
```

> [!NOTE]
> No Windows, o backend detecta o Microsoft Edge instalado automaticamente para gerar PDFs. Se estiver em outro caminho, defina `BROWSER_EXECUTABLE_PATH` em `backend/.env`.

### 3. Com registro on-chain (opcional)

1. Compile, teste e faça deploy de [`contract/`](contract/README.md) em uma testnet (ex.: Ethereum Sepolia ou Base Sepolia) via Foundry.
2. Preencha `RPC_URL`, `REGISTRY_ADDRESS`, `ISSUER_PRIVATE_KEY` (e opcionalmente `EXPLORER_TX_BASE_URL`) em `backend/.env`.
3. O endpoint `GET /health` do backend passa a retornar `{ "ok": true, "onChain": true }`.

## Deploy

Este repositório funciona como **monorepo**:

- **Vercel (`frontend`)**: crie um projeto apontando para este repositório com `Root Directory = frontend` e defina `NEXT_PUBLIC_API_BASE_URL` com a URL pública do backend.
- **Vercel (`backend`)**: crie um segundo projeto apontando para o mesmo repositório com `Root Directory = backend` (já configurado em [`backend/vercel.json`](backend/vercel.json)) e defina `FRONTEND_ORIGIN` com a URL pública do frontend, além das variáveis de blockchain se aplicável.
- **Contrato (`contract`)**: publicado diretamente na testnet via `forge script`.

> [!WARNING]
> Em ambiente serverless (Vercel) sem `DATA_DIR` persistente, os arquivos gerados pelo backend ficam em `/tmp/data` (efêmero). Consulte os detalhes em [`backend/README.md`](backend/README.md).

## Estrutura

```text
certificados/
├── frontend/     # App Next.js (interface web + modo demonstração)
├── backend/      # API Express (PDF, SHA-256, integração viem e Vercel)
└── contract/     # Smart contract SeloRegistry (Foundry / Solidity)
```

## Status e segurança

- Projeto de demonstração em testnet — **não houve auditoria externa de segurança** no contrato.
- Nunca versione `.env`, `.env.local`, `ISSUER_PRIVATE_KEY` ou frases `MNEMONIC`.
- O ABI em `contract/abi/SeloRegistry.json` é espelhado em `backend/src/abi/SeloRegistry.json`; ao alterar o contrato, mantenha ambos sincronizados.

## Autor

Feito por **Marcelo Meloni** · [LinkedIn](https://www.linkedin.com/in/marcelommasson) · [GitHub](https://github.com/marcelomeloni)
