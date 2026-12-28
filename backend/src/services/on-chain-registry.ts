import {
  createPublicClient,
  createWalletClient,
  http,
  type Abi,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import registryAbi from "../abi/SeloRegistry.json" with { type: "json" };
import type { AppConfig } from "../config/app-config.js";

const REGISTRY_ABI = registryAbi as unknown as Abi;
const ZERO_HASH: Hex = `0x${"0".repeat(64)}`;

export interface OnChainRegistry {
  readonly enabled: boolean;
  register(id: string, pdfHash: Hex): Promise<Hex | null>;
  findPdfHashById(id: string): Promise<Hex | null>;
  findIdByPdfHash(pdfHash: Hex): Promise<string | null>;
  verifyById(id: string, pdfHash: Hex): Promise<boolean>;
}

export function createOnChainRegistry(config: AppConfig): OnChainRegistry {
  const { rpcUrl, registryAddress, issuerPrivateKey } = config;
  if (!rpcUrl || !registryAddress || !issuerPrivateKey) {
    return disabledRegistry();
  }

  const abi = REGISTRY_ABI;
  const transport = http(rpcUrl);
  const publicClient = createPublicClient({ transport });
  const account = privateKeyToAccount(issuerPrivateKey);
  const walletClient = createWalletClient({ account, transport });

  return {
    enabled: true,
    async register(id, pdfHash) {
      const hash = await walletClient.writeContract({
        address: registryAddress,
        abi,
        functionName: "register",
        args: [id, pdfHash],
        account,
        chain: undefined,
      });
      await publicClient.waitForTransactionReceipt({ hash });
      return hash;
    },
    async findPdfHashById(id) {
      const hash = await publicClient.readContract({
        address: registryAddress,
        abi,
        functionName: "pdfHashById",
        args: [id],
      });
      return hash === ZERO_HASH ? null : (hash as Hex);
    },
    async findIdByPdfHash(pdfHash) {
      const result = await publicClient.readContract({
        address: registryAddress,
        abi,
        functionName: "verifyByPdfHash",
        args: [pdfHash],
      });
      const [registered, id] = result as [boolean, string];
      return registered ? id : null;
    },
    async verifyById(id, pdfHash) {
      return publicClient.readContract({
        address: registryAddress,
        abi,
        functionName: "verifyById",
        args: [id, pdfHash],
      }) as Promise<boolean>;
    },
  };
}

function disabledRegistry(): OnChainRegistry {
  return {
    enabled: false,
    async register() {
      return null;
    },
    async findPdfHashById() {
      return null;
    },
    async findIdByPdfHash() {
      return null;
    },
    async verifyById() {
      return false;
    },
  };
}
