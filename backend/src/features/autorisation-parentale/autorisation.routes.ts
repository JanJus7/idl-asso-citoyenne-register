import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFString,
  PDFTextField,
} from 'pdf-lib';
import {
  OLLAMA_MODEL,
  extraireDonneesViaOllama,
  type DonneesAttendues,
  type DonneesExtraitesIA,
} from './ollama.service.js';
import { creer, supprimer } from './autorisation.store.js';
import { genererModeleAutorisationBytes } from './templateAutorisation.js';
import type { PreStatutIA, ResultatPreValidation, SourceIA } from './types.js';

export const routerAutorisations = Router();

const TAILLE_MAX_OCTETS = 5 * 1024 * 1024; // 5 Mo
const SEUIL_TEXTE_MIN = 20;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TAILLE_MAX_OCTETS, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Format non supporté : déposez un fichier PDF.'));
    }
  },
});

const LIBELLES_CHAMPS: Record<string, string> = {
  nom_tuteur: 'Nom du tuteur (responsable légal)',
  adresse_tuteur: 'Adresse du tuteur',
  telephone_tuteur: 'Téléphone du tuteur',
  nom_enfant: "Nom de l'enfant",
  date_naissance_enfant: "Date de naissance de l'enfant",
  fait_a: 'Lieu de signature (fait à)',
  date_signature: 'Date de signature',
};

const CIVILITES = new Set(['m', 'mr', 'mme', 'mlle', 'dr']);

const MOTS_INVALIDES = new Set([
  'non',
  'no',
  'nope',
  'oui',
  'yes',
  'rien',
  'aucun',
  'aucune',
  'neant',
  'nul',
  'null',
  'none',
  'na',
  'inconnu',
  'inconnue',
  'vide',
  'sans',
  'test',
  'demo',
  'exemple',
  'xxx',
  'abc',
  'asdf',
  'azerty',
  'qwerty',
  'jsp',
]);

const MOIS_FR: Record<string, number> = {
  janvier: 1,
  fevrier: 2,
  mars: 3,
  avril: 4,
  mai: 5,
  juin: 6,
  juillet: 7,
  aout: 8,
  septembre: 9,
  octobre: 10,
  novembre: 11,
  decembre: 12,
};

interface ResultatExtraction {
  textePourIA: string;
  valeursAcro: Record<string, string>;
  nbAcroTotal: number;
  nbAcroRemplis: number;
  nbFreeText: number;
}

function parseId(brut: unknown): number | null {
  const n = Number(brut);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function decoderNomFichierUtf8(originalname: string): string {
  const decode = Buffer.from(originalname, 'latin1').toString('utf8');
  return decode.includes('\ufffd') ? originalname : decode;
}

function repondreErreur(res: Response, status: number, message: string): void {
  res.status(status).json({ error: message });
}

function normaliser(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Dopuszcza jednoliterowe nazwiska (np. "O", "Y") — wymaga min. 2 członów (imię + nazwisko).
function tokensNom(s: string): string[] {
  return normaliser(s)
    .split(' ')
    .filter((m) => /^[a-z]+$/.test(m) && !CIVILITES.has(m));
}

function estNomCompletValide(valeur: string): boolean {
  return tokensNom(valeur).length >= 2;
}

function nomsIdentiques(a: string, b: string): boolean {
  const ta = tokensNom(a).sort();
  const tb = tokensNom(b).sort();
  return ta.length >= 2 && ta.length === tb.length && ta.every((t, i) => t === tb[i]);
}

function nomCorrespond(valeurPdf: string, attendu: string): boolean {
  const motsPdf = new Set(tokensNom(valeurPdf));
  const motsAttendus = tokensNom(attendu);
  return motsAttendus.length > 0 && motsAttendus.every((t) => motsPdf.has(t));
}

// Dopuszcza dowolną nazwę zawierającą przynajmniej jedną literę (np. "Y", "Non", "Brest").
function estLieuValide(valeur: string): boolean {
  return /[a-z]/.test(normaliser(valeur));
}

function estDateSignatureValide(texte: string): boolean {
  let jour: number | null = null;
  let mois: number | null = null;
  let annee: number | null = null;

  const mFr = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/.exec(texte);
  const mIso = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(texte);
  const mTxt = /\b(\d{1,2})\s+([a-z]+)\s+(\d{4})\b/.exec(normaliser(texte));

  if (mFr && mFr[1] && mFr[2] && mFr[3]) {
    jour = Number(mFr[1]);
    mois = Number(mFr[2]);
    const y = Number(mFr[3]);
    annee = mFr[3].length === 2 ? 2000 + y : y;
  } else if (mIso && mIso[1] && mIso[2] && mIso[3]) {
    annee = Number(mIso[1]);
    mois = Number(mIso[2]);
    jour = Number(mIso[3]);
  } else if (mTxt && mTxt[1] && mTxt[2] && mTxt[3]) {
    const moisNum = MOIS_FR[mTxt[2]];
    if (moisNum !== undefined) {
      jour = Number(mTxt[1]);
      mois = moisNum;
      annee = Number(mTxt[3]);
    }
  }

  if (jour === null || mois === null || annee === null) return false;
  if (mois < 1 || mois > 12 || jour < 1 || jour > 31) return false;

  const date = new Date(annee, mois - 1, jour);
  if (date.getFullYear() !== annee || date.getMonth() !== mois - 1 || date.getDate() !== jour) {
    return false;
  }

  const maintenant = new Date();
  const maxDate = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + 1);
  const minDate = new Date(maintenant.getFullYear() - 1, maintenant.getMonth(), maintenant.getDate());
  return date >= minDate && date <= maxDate;
}

function decoderTextePdf(doc: PDFDocument, raw: ReturnType<PDFDict['get']>): string {
  if (!raw) return '';
  const obj = doc.context.lookup(raw);
  if (obj instanceof PDFString || obj instanceof PDFHexString) {
    return obj.decodeText().trim();
  }
  return '';
}

async function extraireContenuPdf(buffer: Buffer): Promise<ResultatExtraction> {
  const uint8 = new Uint8Array(buffer);
  const parsed = await pdfParse(uint8);
  const textePage = (parsed.text ?? '').trim();

  const valeursAcro: Record<string, string> = {};
  const lignesAcroToutes: string[] = [];
  const lignesAcroRemplies: string[] = [];
  const freeTexts: string[] = [];
  const vus = new Set<string>();

  try {
    const doc = await PDFDocument.load(uint8, { ignoreEncryption: true });

    for (const field of doc.getForm().getFields()) {
      if (field instanceof PDFTextField) {
        const nom = field.getName();
        const valeur = (field.getText() ?? '').trim();
        valeursAcro[nom] = valeur;
        const libelle = LIBELLES_CHAMPS[nom] ?? nom;
        if (valeur !== '') {
          lignesAcroRemplies.push(`${libelle} : ${valeur}`);
          lignesAcroToutes.push(`${libelle} : ${valeur}`);
        } else {
          lignesAcroToutes.push(`${libelle} : (champ vide)`);
        }
      }
    }

    for (const page of doc.getPages()) {
      const annotsRaw = page.node.get(PDFName.of('Annots'));
      if (!annotsRaw) continue;
      const annots = doc.context.lookup(annotsRaw);
      if (!(annots instanceof PDFArray)) continue;

      for (let i = 0; i < annots.size(); i++) {
        const annot = doc.context.lookup(annots.get(i));
        if (!(annot instanceof PDFDict)) continue;

        const subtypeRaw = annot.get(PDFName.of('Subtype'));
        const subtype = subtypeRaw ? doc.context.lookup(subtypeRaw) : undefined;
        if (subtype !== PDFName.of('FreeText') && subtype !== PDFName.of('Text')) {
          continue;
        }

        const brut =
          decoderTextePdf(doc, annot.get(PDFName.of('Contents'))) ||
          decoderTextePdf(doc, annot.get(PDFName.of('RV'))).replace(/<[^>]+>/g, ' ');
        const propre = brut.replace(/\s+/g, ' ').trim();
        if (propre !== '' && !vus.has(propre)) {
          vus.add(propre);
          freeTexts.push(propre);
        }
      }
    }
  } catch (err) {
    console.warn(
      '[autorisations] pdf-lib ne peut pas lire les champs/annotations :',
      err instanceof Error ? err.message : String(err),
    );
  }

  const sections: string[] = [];
  if (lignesAcroRemplies.length > 0) {
    const lignesForm = freeTexts.length === 0 ? lignesAcroToutes : lignesAcroRemplies;
    sections.push(`CHAMPS DU FORMULAIRE :\n${lignesForm.join('\n')}`);
    if (freeTexts.length > 0) {
      sections.push(`ANNOTATIONS ACROBAT (REMPLIR ET SIGNER) :\n${freeTexts.join('\n')}`);
    }
  } else if (freeTexts.length > 0) {
    sections.push(`ANNOTATIONS ACROBAT (REMPLIR ET SIGNER) :\n${freeTexts.join('\n')}`);
  } else {
    if (lignesAcroToutes.length > 0) {
      sections.push(`CHAMPS DU FORMULAIRE :\n${lignesAcroToutes.join('\n')}`);
    }
    if (textePage !== '') {
      sections.push(`TEXTE DU DOCUMENT :\n${textePage}`);
    }
  }

  const textePourIA = sections
    .join('\n\n')
    .split('\n')
    .filter((l) => !/naissance/i.test(l))
    .join('\n')
    .trim();

  return {
    textePourIA,
    valeursAcro,
    nbAcroTotal: Object.keys(valeursAcro).length,
    nbAcroRemplis: lignesAcroRemplies.length,
    nbFreeText: freeTexts.length,
  };
}

function validerDonneesExtraites(
  donneesIA: DonneesExtraitesIA,
  extraction: ResultatExtraction,
  attendu: DonneesAttendues,
): ResultatPreValidation {
  // Si le PDF est un formulaire AcroForm sans annotations libres, un champ AcroForm vide reste vide
  // (empêche toute hallucination du modèle sur un champ non rempli).
  const modeAcroStrict = extraction.nbAcroTotal > 0 && extraction.nbFreeText === 0;
  const tuteur = modeAcroStrict && !extraction.valeursAcro.nom_tuteur ? '' : donneesIA.tuteur;
  const enfant = modeAcroStrict && !extraction.valeursAcro.nom_enfant ? '' : donneesIA.enfant;
  const dateSignature = modeAcroStrict && !extraction.valeursAcro.date_signature ? '' : donneesIA.dateSignature;
  const lieuSignature = modeAcroStrict && !extraction.valeursAcro.fait_a ? '' : donneesIA.lieuSignature;

  const erreurs: string[] = [];

  // 1. Tuteur
  let tuteurOk = estNomCompletValide(tuteur);
  if (!tuteurOk) {
    erreurs.push('nom complet du tuteur manquant ou invalide');
  } else if (enfant && nomsIdentiques(tuteur, enfant)) {
    tuteurOk = false;
    erreurs.push("le responsable légal ne peut pas être identique à l'enfant");
  } else if (attendu.tuteur && !nomCorrespond(tuteur, attendu.tuteur)) {
    tuteurOk = false;
    erreurs.push(`le tuteur indiqué ne correspond pas au dossier (${attendu.tuteur})`);
  }

  // 2. Enfant
  let enfantOk = estNomCompletValide(enfant);
  if (!enfantOk) {
    erreurs.push("nom complet de l'enfant manquant ou invalide");
  } else if (attendu.enfant && !nomCorrespond(enfant, attendu.enfant)) {
    enfantOk = false;
    erreurs.push(`le nom de l'enfant indiqué ne correspond pas à l'inscription (${attendu.enfant})`);
  }

  // 3. Date de signature
  const dateOk = estDateSignatureValide(dateSignature);
  if (!dateOk) {
    erreurs.push('date de signature absente, invalide ou incohérente');
  }

  // 4. Lieu de signature
  let lieuOk = estLieuValide(lieuSignature);
  if (!lieuOk) {
    erreurs.push(
      lieuSignature
        ? `lieu de signature invalide (« ${lieuSignature} »)`
        : 'lieu de signature absent',
    );
  } else if (attendu.lieu && !nomCorrespond(lieuSignature, attendu.lieu)) {
    lieuOk = false;
    erreurs.push(`le lieu de signature ne correspond pas au dossier (${attendu.lieu})`);
  }

  const raison =
    erreurs.length === 0
      ? 'Tous les éléments requis sont présents et conformes.'
      : `Non conforme : ${erreurs.join(' ; ')}.`;

  return { tuteurOk, enfantOk, dateOk, lieuOk, raison };
}

routerAutorisations.post(
  '/upload',
  (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, (err?: unknown) => {
      if (err) {
        const message =
          err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
            ? 'Fichier trop volumineux : 5 Mo maximum.'
            : err instanceof Error
              ? err.message
              : 'Téléversement invalide.';
        repondreErreur(res, 400, message);
        return;
      }
      next();
    });
  },
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        repondreErreur(res, 400, 'Aucun fichier reçu : le champ « file » est attendu.');
        return;
      }

      const adhesionId = parseId(req.body?.adhesionId) ?? 1;
      const attendu: DonneesAttendues = {
        tuteur: String(req.body?.tuteurAttendu ?? '').trim() || undefined,
        enfant: String(req.body?.enfantAttendu ?? '').trim() || undefined,
        lieu: String(req.body?.lieuAttendu ?? '').trim() || undefined,
      };

      let extraction: ResultatExtraction;
      try {
        extraction = await extraireContenuPdf(req.file.buffer);
      } catch {
        repondreErreur(res, 422, 'Impossible de lire ce PDF : le fichier est peut-être corrompu.');
        return;
      }

      let preStatut: PreStatutIA;
      let resultatIA: ResultatPreValidation | null = null;
      let sourceIA: SourceIA;

      if (extraction.textePourIA.length < SEUIL_TEXTE_MIN) {
        preStatut = 'A_VERIFIER_MANUELLEMENT';
        sourceIA = 'scan-sans-texte';
      } else {
        const { donnees, source } = await extraireDonneesViaOllama(extraction.textePourIA);
        resultatIA = validerDonneesExtraites(donnees, extraction, attendu);
        sourceIA = source;
        preStatut =
          resultatIA.tuteurOk && resultatIA.enfantOk && resultatIA.dateOk && resultatIA.lieuOk
            ? 'PRE_VALIDE'
            : 'A_VERIFIER_MANUELLEMENT';
      }

      const enregistrement = creer({
        adhesionId,
        nomFichier: decoderNomFichierUtf8(req.file.originalname),
        dateDepot: new Date().toISOString(),
        statutValidation: 'EN_ATTENTE',
        preStatut,
        resultatIA,
      });

      const flags = resultatIA
        ? `T=${+resultatIA.tuteurOk} E=${+resultatIA.enfantOk} D=${+resultatIA.dateOk} L=${+resultatIA.lieuOk}`
        : 'none';
      console.log(
        `[autorisations] #${enregistrement.id} « ${enregistrement.nomFichier} » | ` +
          `chars=${extraction.textePourIA.length} acro=${extraction.nbAcroRemplis}/${extraction.nbAcroTotal} ` +
          `freeText=${extraction.nbFreeText} | source=${sourceIA} [${flags}] -> ${preStatut}`,
      );

      res.status(201).json({
        autorisation: enregistrement,
        meta: { sourceIA, modele: OLLAMA_MODEL, caracteresExtraits: extraction.textePourIA.length },
      });
    } catch (err) {
      next(err);
    }
  },
);

routerAutorisations.get('/modele', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const octets = await genererModeleAutorisationBytes();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent('Modele-Autorisation-Parentale.pdf')}`,
    );
    res.send(Buffer.from(octets));
  } catch (err) {
    next(err);
  }
});

routerAutorisations.delete('/:id', (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === null) {
    repondreErreur(res, 400, 'Identifiant invalide.');
    return;
  }
  if (!supprimer(id)) {
    repondreErreur(res, 404, 'Autorisation introuvable.');
    return;
  }
  res.json({ ok: true });
});