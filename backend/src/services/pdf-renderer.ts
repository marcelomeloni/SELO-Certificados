import serverlessChromium from "@sparticuz/chromium";
import puppeteer, { type Browser } from "puppeteer-core";
import { renderCertificateHtml } from "../templates/certificate-template.js";
import type { PdfContent } from "../types.js";

export interface PdfRenderer {
  render(content: PdfContent): Promise<Uint8Array>;
  close(): Promise<void>;
}

export function createPdfRenderer(executablePath: string | null): PdfRenderer {
  let browserPromise: Promise<Browser> | null = null;

  async function getBrowser(): Promise<Browser> {
    if (!browserPromise) {
      browserPromise = launchBrowser(executablePath);
    }
    return browserPromise;
  }

  return {
    async render(content: PdfContent): Promise<Uint8Array> {
      const browser = await getBrowser();
      const page = await browser.newPage();
      try {
        await page.setContent(renderCertificateHtml(content), { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        return await page.pdf({
          format: "A4",
          printBackground: true,
          preferCSSPageSize: false,
          margin: { top: "0", right: "0", bottom: "0", left: "0" },
        });
      } finally {
        await page.close();
      }
    },
    async close(): Promise<void> {
      if (browserPromise) {
        const browser = await browserPromise;
        browserPromise = null;
        await browser.close();
      }
    },
  };
}

async function launchBrowser(executablePath: string | null): Promise<Browser> {
  if (executablePath) {
    return puppeteer.launch({ executablePath, headless: true });
  }
  if (process.platform === "win32") {
    throw new Error(
      "Chromium/Edge não encontrado. Defina BROWSER_EXECUTABLE_PATH no .env.",
    );
  }
  // Linux/serverless (Vercel): usar o Chromium embutido do @sparticuz/chromium.
  return puppeteer.launch({
    executablePath: await serverlessChromium.executablePath(),
    args: serverlessChromium.args,
    headless: true,
  });
}
