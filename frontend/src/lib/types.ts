export interface CertificateRecord {
  id: string;
  name: string;
  issuedAt: string;
  transactionUrl: string;
  originalUrl: string;
  demo: boolean;
  pdfBase64?: string;
}

export interface VerificationOutcome {
  authentic: boolean;
  message: string;
  id?: string;
}

export interface RegistryLookup {
  status: "registered" | "not-found";
  record: CertificateRecord | null;
}

export interface CertificateApi {
  generate(name: string): Promise<CertificateRecord>;
  findById(id: string): Promise<CertificateRecord | null>;
  lookupRegistry(id: string): Promise<RegistryLookup>;
  verify(id: string, file: File): Promise<VerificationOutcome>;
  verifyByPdf(file: File): Promise<VerificationOutcome>;
  download(record: CertificateRecord): Promise<void>;
}
