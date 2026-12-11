// Déclaration de types pour le point d'entrée interne de pdf-parse@1.
// On importe volontairement 'pdf-parse/lib/pdf-parse.js' (et non 'pdf-parse')
// car index.js de pdf-parse exécute un mode debug (lecture d'un fichier de test)
// lorsque module.parent est indéfini, ce qui crash sous ESM.
declare module 'pdf-parse/lib/pdf-parse.js' {
  interface PdfParseData {
    numpages: number;
    numrender: number;
    info: Record<string, unknown>;
    metadata: unknown;
    version: string;
    text: string;
  }

  interface PdfParseOptions {
    max?: number;
    version?: string;
  }

  function pdfParse(dataBuffer: Buffer | Uint8Array, options?: PdfParseOptions): Promise<PdfParseData>;

  export = pdfParse;
}
