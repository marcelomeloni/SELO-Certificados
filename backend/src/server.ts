import { createApp } from "./app.js";

const { app, service, config } = createApp();
const server = app.listen(config.port, () => {
  console.log(`SELO backend em http://localhost:${config.port}`);
});

async function shutdown(): Promise<void> {
  server.close();
  await service.close();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
