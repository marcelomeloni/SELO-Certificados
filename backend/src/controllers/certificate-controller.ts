import type { NextFunction, Request, RequestHandler, Response } from "express";

import type { CertificateService } from "../services/certificate-service.js";
import {
  INVALID_FILE_MESSAGE,
  INVALID_NAME_MESSAGE,
  NOT_FOUND_MESSAGE,
} from "../utils/messages.js";

const MAX_NAME_LENGTH = 80;

export interface CertificateController {
  readonly generate: RequestHandler;
  readonly findById: RequestHandler;
  readonly downloadPdf: RequestHandler;
  readonly verifyById: RequestHandler;
  readonly verifyByPdf: RequestHandler;
}

export function createCertificateController(
  service: CertificateService,
): CertificateController {
  return {
    generate: asyncHandler(async (req, res) => {
      const name = readName(req.body);
      if (!name) {
        res.status(400).json({ message: INVALID_NAME_MESSAGE });
        return;
      }
      const record = await service.generate(name);
      res.status(201).json(record);
    }),

    findById: asyncHandler(async (req, res) => {
      const record = await service.findById(String(req.params.id ?? ""));
      if (!record) {
        res.status(404).json({ message: NOT_FOUND_MESSAGE });
        return;
      }
      res.json(record);
    }),

    downloadPdf: asyncHandler(async (req, res) => {
      const pdf = await service.getPdf(String(req.params.id ?? ""));
      if (!pdf) {
        res.status(404).json({ message: NOT_FOUND_MESSAGE });
        return;
      }
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${pdf.fileName}"`,
      );
      res.send(Buffer.from(pdf.bytes));
    }),

    verifyById: asyncHandler(async (req, res) => {
      const file = req.file;
      if (!file) {
        res.status(400).json({ message: INVALID_FILE_MESSAGE });
        return;
      }
      const outcome = await service.verifyById(
        String(req.params.id ?? ""),
        new Uint8Array(file.buffer),
      );
      res.json(outcome);
    }),

    verifyByPdf: asyncHandler(async (req, res) => {
      const file = req.file;
      if (!file) {
        res.status(400).json({ message: INVALID_FILE_MESSAGE });
        return;
      }
      const outcome = await service.verifyByPdf(new Uint8Array(file.buffer));
      res.json(outcome);
    }),
  };
}

function readName(body: unknown): string | null {
  if (!body || typeof body !== "object" || !("name" in body)) {
    return null;
  }
  const candidate = (body as { name: unknown }).name;
  if (typeof candidate !== "string") {
    return null;
  }
  const trimmed = candidate.trim();
  return trimmed && trimmed.length <= MAX_NAME_LENGTH ? trimmed : null;
}

type AsyncHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void>;

function asyncHandler(handler: AsyncHandler): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}
