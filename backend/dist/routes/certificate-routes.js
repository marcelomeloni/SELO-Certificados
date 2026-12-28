import { Router } from "express";
import multer from "multer";
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export function createCertificateRoutes(controller) {
    const router = Router();
    const upload = multer({
        storage: multer.memoryStorage(),
        limits: { fileSize: MAX_UPLOAD_BYTES },
    });
    router.post("/certificates", controller.generate);
    router.post("/certificates/verify", upload.single("file"), controller.verifyByPdf);
    router.get("/certificates/:id", controller.findById);
    router.get("/certificates/:id/pdf", controller.downloadPdf);
    router.post("/certificates/:id/verify", upload.single("file"), controller.verifyById);
    return router;
}
