import serverlessChromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { renderCertificateHtml } from "../templates/certificate-template.js";
export function createPdfRenderer(executablePath) {
    let browserPromise = null;
    async function getBrowser() {
        if (!browserPromise) {
            browserPromise = launchBrowser(executablePath);
        }
        return browserPromise;
    }
    return {
        async render(content) {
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
            }
            finally {
                await page.close();
            }
        },
        async close() {
            if (browserPromise) {
                const browser = await browserPromise;
                browserPromise = null;
                await browser.close();
            }
        },
    };
}
async function launchBrowser(executablePath) {
    if (executablePath) {
        return puppeteer.launch({ executablePath, headless: true });
    }
    if (process.platform === "win32") {
        throw new Error("Chromium/Edge não encontrado. Defina BROWSER_EXECUTABLE_PATH no .env.");
    }
    // Linux/serverless (Vercel): usar o Chromium embutido do @sparticuz/chromium.
    return puppeteer.launch({
        executablePath: await serverlessChromium.executablePath(),
        args: serverlessChromium.args,
        headless: true,
    });
}
