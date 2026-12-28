import { cpSync, mkdirSync } from "node:fs";

mkdirSync("dist/templates", { recursive: true });
cpSync("src/templates/certificate.html", "dist/templates/certificate.html");
cpSync("assets/fonts", "dist/assets/fonts", { recursive: true });
