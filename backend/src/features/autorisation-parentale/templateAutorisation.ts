import fs from 'node:fs';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

// Construit le modèle d'autorisation parentale (A4, champs AcroForm remplissables).
async function construireDocumentModele(): Promise<PDFDocument> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const form = pdfDoc.getForm();

  const textColor = rgb(0.12, 0.14, 0.18);
  const mutedColor = rgb(0.4, 0.45, 0.52);
  const fieldBg = rgb(0.96, 0.98, 1);
  const fieldBorder = rgb(0.55, 0.65, 0.8);

  // Nagłówek
  page.drawText('AUTORISATION PARENTALE', {
    x: 55,
    y: 775,
    size: 18,
    font: boldFont,
    color: textColor,
  });
  page.drawText("Participation d'un adhérent mineur aux activités de l'association", {
    x: 55,
    y: 755,
    size: 11,
    font,
    color: mutedColor,
  });
  page.drawLine({
    start: { x: 55, y: 742 },
    end: { x: 540, y: 742 },
    thickness: 1,
    color: rgb(0.8, 0.84, 0.9),
  });

  // Pomocnik do rysowania etykiety + interaktywnego pola AcroForm
  const addField = (label: string, fieldName: string, y: number, width = 280) => {
    page.drawText(label, { x: 55, y: y + 5, size: 11, font: boldFont, color: textColor });
    const field = form.createTextField(fieldName);
    field.addToPage(page, {
      x: 260,
      y,
      width,
      height: 22,
      borderWidth: 1,
      borderColor: fieldBorder,
      backgroundColor: fieldBg,
    });
    field.setFontSize(11);
  };

  addField('Responsable légal (Nom et Prénom) :', 'nom_tuteur', 695);
  addField('Adresse complète :', 'adresse_tuteur', 660);
  addField('Téléphone :', 'telephone_tuteur', 625, 180);
  addField('Enfant mineur (Nom et Prénom) :', 'nom_enfant', 580);
  addField("Date de naissance de l'enfant :", 'date_naissance_enfant', 545, 140);

  // Treść oświadczenia
  const legalLines = [
    "Je soussigné(e), responsable légal(e) désigné(e) ci-dessus, déclare autoriser l'enfant",
    "mineur nommé ci-dessus à adhérer et à participer pleinement aux activités de loisir",
    "organisées par l'association pour la saison en cours.",
    '',
    "J'atteste avoir pris connaissance du règlement intérieur de l'association et autorise",
    'les responsables encadrants à prendre, le cas échéant, toutes les mesures utiles',
    "en cas d'urgence médicale.",
  ];

  let textY = 495;
  for (const line of legalLines) {
    if (line) {
      page.drawText(line, { x: 55, y: textY, size: 10.5, font, color: textColor });
    }
    textY -= 18;
  }

  // Miejsce i data podpisu
  addField('Fait à (Ville) :', 'fait_a', 325, 200);
  addField('Date (JJ/MM/AAAA) :', 'date_signature', 290, 140);

  // Ramka na podpis (działa przy wydruku i przy podpisie w Acrobat Readerze)
  page.drawText('Signature du responsable légal :', {
    x: 55,
    y: 245,
    size: 11,
    font: boldFont,
    color: textColor,
  });
  page.drawRectangle({
    x: 55,
    y: 165,
    width: 260,
    height: 70,
    borderWidth: 1,
    borderColor: fieldBorder,
    color: rgb(0.99, 0.99, 1),
  });

  return pdfDoc;
}

// Variante « fichier » (CLI / génération hors ligne) : écrit le PDF sur disque.
export async function generateAutorisationTemplate(outputPath: string): Promise<void> {
  const pdfDoc = await construireDocumentModele();
  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(outputPath, pdfBytes);
}

// Variante « API » : renvoie les octets du modèle (utilisée par GET /api/autorisations/modele,
// servi directement au navigateur via le bouton « Télécharger le PDF »).
export async function genererModeleAutorisationBytes(): Promise<Uint8Array> {
  const pdfDoc = await construireDocumentModele();
  return pdfDoc.save();
}