import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderCertificateHtml } from "./certificate-template.js";
describe("renderCertificateHtml", () => {
    it("substitui todos os placeholders, incluindo o ID no título e no campo Registro", () => {
        const html = renderCertificateHtml({
            id: "3EBC-C1F0",
            name: "Marcelo Meloni",
            verifyUrl: "http://localhost:3000/?id=3EBC-C1F0",
        });
        assert.doesNotMatch(html, /\{\{[A-Z_]+\}\}/);
        assert.match(html, /<title>SELO — Certificado 3EBC-C1F0<\/title>/);
        assert.match(html, /<p class="label">Registro<\/p>\s*<p class="id">3EBC-C1F0<\/p>/);
        assert.match(html, /<p class="name">Marcelo Meloni<\/p>/);
        assert.match(html, /<a class="verify-link" href="http:\/\/localhost:3000\/\?id=3EBC-C1F0">Verificar no site ↗<\/a>/);
    });
});
