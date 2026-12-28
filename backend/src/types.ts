export interface CertificateRecord {
  id: string;
  name: string;
  issuedAt: string;
  transactionUrl: string;
  originalUrl: string;
  pdfBase64?: string;
}

export interface StoredCertificate {
  id: string;
  name: string;
  issuedAt: string;
  pdfHash: string;
  pdfFileName: string;
  transactionUrl: string;
}

export interface PdfFile {
  fileName: string;
  bytes: Uint8Array;
}

export interface VerificationOutcome {
  authentic: boolean;
  message: string;
  id?: string;
}

export interface PdfContent {
  id: string;
  name: string;
  verifyUrl: string;
}
