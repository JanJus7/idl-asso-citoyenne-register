export const OLLAMA_URL = (process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434').replace(/\/+$/, '');
export const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? 'qwen2.5:1.5b';

const DEMO_FALLBACK = (process.env.DEMO_FALLBACK ?? 'true').toLowerCase() === 'true';
const TIMEOUT_MS = Number.parseInt(process.env.OLLAMA_TIMEOUT_MS ?? '45000', 10);

export function demoFallbackActif(): boolean {
  return DEMO_FALLBACK;
}

export interface DonneesAttendues {
  tuteur?: string;
  enfant?: string;
  lieu?: string;
}

export interface DonneesExtraitesIA {
  tuteur: string;
  enfant: string;
  dateSignature: string;
  lieuSignature: string;
}

export type SourceIAOllama = 'ollama' | 'demo-fallback';

const SCHEMA_EXTRACTION = {
  type: 'object',
  properties: {
    tuteur: { type: 'string' },
    enfant: { type: 'string' },
    dateSignature: { type: 'string' },
    lieuSignature: { type: 'string' },
  },
  required: ['tuteur', 'enfant', 'dateSignature', 'lieuSignature'],
  additionalProperties: false,
} as const;

const PROMPT_SYSTEME = [
  "Tu extrais 4 champs d'une autorisation parentale française. Réponds UNIQUEMENT en JSON.",
  '- tuteur : nom et prénom du responsable légal (ou "" si absent ou "(champ vide)").',
  '- enfant : nom et prénom de l\'enfant mineur (ou "" si absent ou "(champ vide)").',
  '- dateSignature : date de signature (ou "" si absente ou "(champ vide)").',
  '- lieuSignature : ville ou lieu de signature (ou "" si absent ou "(champ vide)").',
  'Recopie exactement le texte présent sans rien inventer.',
].join(' ');

function nettoyerValeur(v: unknown): string {
  if (typeof v !== 'string') return '';
  const propre = v.trim();
  return /champ\s+vide/i.test(propre) ? '' : propre;
}

function parserJsonExtraction(brut: string): DonneesExtraitesIA {
  const match = /\{[\s\S]*\}/.exec(brut);
  if (!match) throw new Error("La réponse d'Ollama ne contient aucun objet JSON.");
  const parsed = JSON.parse(match[0]) as Record<string, unknown>;
  return {
    tuteur: nettoyerValeur(parsed.tuteur),
    enfant: nettoyerValeur(parsed.enfant),
    dateSignature: nettoyerValeur(parsed.dateSignature),
    lieuSignature: nettoyerValeur(parsed.lieuSignature),
  };
}

function extraireFallback(texte: string): DonneesExtraitesIA {
  const champ = (prefixe: string): string => {
    const brut = new RegExp(`${prefixe}[^:\\n]*:\\s*([^\\n]+)`, 'i').exec(texte)?.[1] ?? '';
    return nettoyerValeur(brut);
  };
  const dateLibre =
    /\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\s+(?:janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[ûu]t|septembre|octobre|novembre|d[ée]cembre)\s+\d{4}\b/i.exec(
      texte,
    )?.[0] ?? '';
  const lieuLibre = /fait\s+[àa]\s*:?\s*([^\n,]+)/i.exec(texte)?.[1]?.trim() ?? '';

  return {
    tuteur: champ('nom du tuteur'),
    enfant: champ("nom de l'enfant"),
    dateSignature: champ('date de signature') || dateLibre,
    lieuSignature: champ('lieu de signature') || lieuLibre,
  };
}

export async function extraireDonneesViaOllama(
  texte: string,
): Promise<{ donnees: DonneesExtraitesIA; source: SourceIAOllama }> {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        options: { temperature: 0 },
        format: SCHEMA_EXTRACTION,
        messages: [
          { role: 'system', content: PROMPT_SYSTEME },
          { role: 'user', content: texte.slice(0, 6000) },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`Ollama a répondu HTTP ${res.status} : ${await res.text().catch(() => '')}`);
    }
    const data = (await res.json()) as { message?: { content?: string } };
    const contenu = data.message?.content ?? '';
    return { donnees: parserJsonExtraction(contenu), source: 'ollama' };
  } catch (err) {
    if (DEMO_FALLBACK) {
      return { donnees: extraireFallback(texte), source: 'demo-fallback' };
    }
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Ollama est indisponible (${OLLAMA_URL}, modèle ${OLLAMA_MODEL}) : pré-validation IA impossible. ${detail}`,
    );
  }
}