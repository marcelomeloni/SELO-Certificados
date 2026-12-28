# SELO — Contrato de Registro

Contrato inteligente [`SeloRegistry`](src/SeloRegistry.sol) em Solidity/Foundry que guarda on-chain o **ID do certificado** e o **hash SHA-256 do PDF**, permitindo verificar autenticidade de forma pública por ID ou apenas pelo arquivo.

![Solidity 0.9.0](https://img.shields.io/badge/Solidity-0.9.0-363636?style=flat-square&logo=solidity&logoColor=white)
![Foundry](https://img.shields.io/badge/Foundry-Forge-0F172A?style=flat-square)
![EVM Cancun](https://img.shields.io/badge/EVM-Cancun-4F46E5?style=flat-square)
![License MIT](https://img.shields.io/badge/License-MIT-15803D?style=flat-square)

> [!NOTE]
> Este diretório faz parte do monorepo SELO. A interface web fica em [`../frontend/`](../frontend/) e a API que assina e consulta o contrato fica em [`../backend/`](../backend/).

## Como funciona

```mermaid
flowchart LR
  Backend["backend/ (wallet owner)"] -->|"register(id, pdfHash)"| Contract["SeloRegistry"]
  Anyone["Qualquer pessoa / RPC público"] -->|"verifyById / verifyByPdfHash"| Contract
  Contract --- Event["CertificateRegistered"]
```

- **Escrita restrita**: apenas o `owner` (carteira do emissor/backend) pode chamar `register` e `transferOwnership`.
- **Registro imutável e único**: cada `id` e cada `pdfHash` só podem ser registrados uma vez (mapeamentos `idHash → pdfHash`, `pdfHash → id` e `idHash → issuedAt`).
- **Leitura pública e privacidade**: qualquer endereço pode verificar um certificado; apenas o ID e o hash SHA-256 vão para a rede — o nome do titular nunca fica on-chain.

## Formato dos dados

- **ID canônico**: `XXXX-XXXX` (9 caracteres: 8 dígitos hexadecimais maiúsculos `0-9` / `A-F` com hífen na posição 4, ex.: `7F3A-92C1`). Validado em `_isValidId`.
- **Hash (`pdfHash`)**: `bytes32` com o SHA-256 dos bytes exatos do PDF entregue ao usuário (não pode ser `bytes32(0)`).

## Interface pública

### Funções

| Função | Tipo | Descrição |
| --- | --- | --- |
| `register(string id, bytes32 pdfHash)` | `onlyOwner` | Registra o par `id ↔ pdfHash` com `block.timestamp` e emite `CertificateRegistered` |
| `pdfHashById(string id)` | `view` | Hash registrado para o ID (`bytes32(0)` se inexistente) |
| `issuedAtById(string id)` | `view` | Timestamp do registro (`0` se inexistente) |
| `verifyById(string id, bytes32 pdfHash)` | `view` | `true` se o ID existe e o hash confere (`false` para `bytes32(0)`) |
| `verifyByPdfHash(bytes32 pdfHash)` | `view` | Retorna `(registered, id)` para verificação apenas pelo hash do PDF |
| `owner()` | `view` | Endereço autorizado a registrar certificados |
| `transferOwnership(address newOwner)` | `onlyOwner` | Transfere o papel de emissor para um novo endereço não-zero |

### Eventos

- `CertificateRegistered(bytes32 indexed idHash, string id, bytes32 indexed pdfHash, uint256 issuedAt)`
- `OwnershipTransferred(address indexed previousOwner, address indexed newOwner)`

### Erros customizados

| Erro | Quando ocorre |
| --- | --- |
| `Unauthorized()` | Chamada a função `onlyOwner` por endereço diferente de `owner()` |
| `InvalidOwner()` | `initialOwner` no construtor ou `newOwner` em `transferOwnership` é `address(0)` |
| `OwnershipUnchanged()` | `transferOwnership` chamado com o mesmo endereço atual |
| `InvalidCertificateId()` | ID fora do formato `XXXX-XXXX` (tamanho, hífen ou hex minúsculo/inválido) |
| `EmptyPdfHash()` | `pdfHash` igual a `bytes32(0)` em `register` |
| `CertificateAlreadyRegistered()` | ID já registrado anteriormente |
| `PdfHashAlreadyRegistered()` | Hash de PDF já vinculado a outro ID |

## Compilar e testar

Pré-requisito: [Foundry](https://getfoundry.sh/) 1.9.0+ (versão registrada no projeto: 1.11.0). O `forge` baixa automaticamente o `solc` `0.9.0` configurado em [`foundry.toml`](foundry.toml) (`evm_version = "cancun"`, `optimizer = true`, `optimizer_runs = 200`).

```bash
forge build
forge test -vv
forge lint
```

Os 12 testes em [`test/SeloRegistry.t.sol`](test/SeloRegistry.t.sol) cobrem registro, verificação por ID e por PDF, hash incorreto/desconhecido, bloqueio de ID/hash duplicados, validação do formato do ID, hash zero, permissões `onlyOwner`, construtor com `address(0)` e transferência de propriedade.

## Deploy em testnet

Configure as variáveis baseadas em [`.env.example`](.env.example):

```bash
cp .env.example .env
# preencha ISSUER_ADDRESS e RPC_URL (ex.: Base Sepolia ou Ethereum Sepolia)
```

Carregue o `.env` na sessão (ou substitua as variáveis diretamente) e rode o script [`script/Deploy.s.sol`](script/Deploy.s.sol):

```bash
forge script script/Deploy.s.sol \
  --rpc-url "$RPC_URL" \
  --private-key "$PRIVATE_KEY" \
  --broadcast \
  --verify
```

> [!WARNING]
> Use apenas redes de testnet por padrão. Mantenha `PRIVATE_KEY` somente na sessão/ambiente (nunca em arquivos versionados).

## Integração com o backend

1. O ABI gerado em [`abi/SeloRegistry.json`](abi/SeloRegistry.json) é idêntico à cópia consumida pelo backend em `../backend/src/abi/SeloRegistry.json` via `viem`. Se alterar o contrato, atualize ambos os arquivos.
2. Após o deploy, configure no [`backend/.env`](../backend/.env.example) (ou no painel da Vercel):
   - `RPC_URL` — endpoint RPC da mesma testnet
   - `REGISTRY_ADDRESS` — endereço retornado no deploy de `SeloRegistry`
   - `ISSUER_PRIVATE_KEY` — chave privada correspondente ao `ISSUER_ADDRESS` (`owner`)
   - `EXPLORER_TX_BASE_URL` — opcional (padrão: `https://sepolia.etherscan.io/tx/`)

## Estrutura de arquivos

```text
contract/
├── abi/SeloRegistry.json       # ABI compilada (espelhada em backend/src/abi/)
├── script/Deploy.s.sol         # Script Foundry de deploy (lê ISSUER_ADDRESS)
├── src/SeloRegistry.sol        # Contrato principal (MIT, Solidity 0.9.0)
├── test/SeloRegistry.t.sol     # Suíte com 12 testes unitários Foundry
├── .env.example                # Modelo com ISSUER_ADDRESS e RPC_URL
└── foundry.toml                # Perfil de compilação (solc 0.9.0, cancun, optimizer)
```

## Status e validação

- Segundo o histórico do repositório: `forge build` e `forge lint` sem erros ou avisos, e 12 testes passando em `forge test`. *(Não reexecutado na última edição deste README.)*
- Não há registros de `broadcast/` versionados neste diretório nem auditoria externa de segurança.
