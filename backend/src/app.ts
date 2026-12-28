import cors from "cors";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { loadConfig, type AppConfig } from "./config/app-config.js";
import { createCertificateController } from "./controllers/certificate-controller.js";
import { createCertificateRoutes } from "./routes/certificate-routes.js";
import {
  createCertificateService,
  type CertificateService,
} from "./services/certificate-service.js";
import { createCertificateStore } from "./services/certificate-store.js";
import { createOnChainRegistry } from "./services/on-chain-registry.js";
import { createPdfRenderer } from "./services/pdf-renderer.js";

export interface AppInstance {
  readonly app: Express;
  readonly service: CertificateService;
  readonly config: AppConfig;
}

export function createApp(config: AppConfig = loadConfig()): AppInstance {
  const registry = createOnChainRegistry(config);
  const service = createCertificateService({
    config,
    store: createCertificateStore(config.dataDir),
    renderer: createPdfRenderer(config.browserExecutablePath),
    registry,
  });
  const controller = createCertificateController(service);

  const app = express();
  app.use(cors({ origin: config.frontendOrigin }));
  app.use(express.json({ limit: "16kb" }));
  app.get("/health", (_req, res) => {
    res.json({ ok: true, onChain: registry.enabled });
  });
  app.use(createCertificateRoutes(controller));
  app.use(handleError);

  return { app, service, config };
}

function handleError(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error(error);
  if (!res.headersSent) {
    res.status(500).json({ message: "Não foi possível concluir a operação." });
  }
}
