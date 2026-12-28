import { readFileSync, writeFileSync } from "node:fs";
import { toHex } from "viem";
import { mnemonicToAccount } from "viem/accounts";

const EXPECTED_ISSUER = "0x304f5ff6f257338f34df464d100d15aee3fb4f17";
const PRIVATE_KEY_LINE = /^ISSUER_PRIVATE_KEY=.*$/m;
const MAX_ADDRESS_INDEX = 10;

const mnemonic = process.env.MNEMONIC?.trim();
if (!mnemonic) {
  throw new Error("Defina a variável MNEMONIC na sessão antes de rodar o script.");
}

const match = findIssuerAccount(mnemonic);
if (!match) {
  throw new Error(
    `Nenhuma conta de 0 a ${MAX_ADDRESS_INDEX - 1} corresponde ao emissor ${EXPECTED_ISSUER}.`,
  );
}

const hdKey = match.account.getHdKey().privateKey;
const privateKey = hdKey ? toHex(hdKey) : null;
if (!privateKey || !/^0x[0-9a-fA-F]{64}$/.test(privateKey)) {
  throw new Error("Chave derivada inválida.");
}

const envPath = ".env";
const current = readFileSync(envPath, "utf8");
const updated = PRIVATE_KEY_LINE.test(current)
  ? current.replace(PRIVATE_KEY_LINE, `ISSUER_PRIVATE_KEY=${privateKey}`)
  : `${current.trimEnd()}\nISSUER_PRIVATE_KEY=${privateKey}\n`;
writeFileSync(envPath, updated, "utf8");

console.log(`OK issuer ${match.address} -> ${envPath} atualizado`);

function findIssuerAccount(phrase) {
  for (let index = 0; index < MAX_ADDRESS_INDEX; index += 1) {
    const account = mnemonicToAccount(phrase, { addressIndex: index });
    if (account.address.toLowerCase() === EXPECTED_ISSUER) {
      return { account, address: account.address };
    }
  }
  return null;
}
