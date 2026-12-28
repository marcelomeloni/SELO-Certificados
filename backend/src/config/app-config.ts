import { existsSync } from "node:fs";
import path from "node:path";

export interface AppConfig {
  readonly port: number;
  readonly frontendOrigin: string;
  readonly browserExecutablePath: string | null;
  readonly dataDir: string;
  readonly rpcUrl: string | null;
  readonly registryAddress: `0x${string}` | null;
  readonly issuerPrivateKey: `0x${string}` | null;
  readonly explorerTxBaseUrl: string;
}

const DEFAULT_PORT = 4000;
const DEFAULT_DATA_DIR = "data";
const SERVERLESS_DATA_DIR = path.resolve("/", "tmp", "data");
const DEFAULT_FRONTEND_ORIGIN = "http://localhost:3000";
const DEFAULT_EXPLORER_TX_BASE_URL = "https://sepolia.etherscan.io/tx/";
const WINDOWS_EDGE_PATHS = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    port: readPort(env.PORT),
    frontendOrigin: (env.FRONTEND_ORIGIN ?? DEFAULT_FRONTEND_ORIGIN).replace(/\/$/, ""),
    browserExecutablePath: resolveBrowserPath(env.BROWSER_EXECUTABLE_PATH),
    dataDir: resolveDataDir(env),
    rpcUrl: nonEmpty(env.RPC_URL),
    registryAddress: readHexAddress(env.REGISTRY_ADDRESS),
    issuerPrivateKey: readHexPrivateKey(env.ISSUER_PRIVATE_KEY),
    explorerTxBaseUrl: env.EXPLORER_TX_BASE_URL ?? DEFAULT_EXPLORER_TX_BASE_URL,
  };
}

function resolveDataDir(env: NodeJS.ProcessEnv): string {
  const configured = nonEmpty(env.DATA_DIR);
  if (env.VERCEL) {
    // Vercel: /var/task é somente leitura; ignora caminhos relativos como DATA_DIR=data.
    return configured && path.isAbsolute(configured)
      ? configured
      : SERVERLESS_DATA_DIR;
  }
  return path.resolve(configured ?? DEFAULT_DATA_DIR);
}

function readPort(value: string | undefined): number {
  const parsed = Number(value ?? DEFAULT_PORT);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : DEFAULT_PORT;
}

function nonEmpty(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function resolveBrowserPath(configured: string | undefined): string | null {
  const explicitPath = nonEmpty(configured);
  if (explicitPath) {
    return explicitPath;
  }
  return WINDOWS_EDGE_PATHS.find((candidate) => existsSync(candidate)) ?? null;
}

function readHexAddress(value: string | undefined): `0x${string}` | null {
  const trimmed = nonEmpty(value);
  return trimmed && /^0x[0-9a-fA-F]{40}$/.test(trimmed)
    ? (trimmed as `0x${string}`)
    : null;
}

function readHexPrivateKey(value: string | undefined): `0x${string}` | null {
  const trimmed = nonEmpty(value);
  return trimmed && /^0x[0-9a-fA-F]{64}$/.test(trimmed)
    ? (trimmed as `0x${string}`)
    : null;
}
