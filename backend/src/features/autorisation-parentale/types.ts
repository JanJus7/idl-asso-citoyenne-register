// Contrat de données du module « Autorisation parentale & pré-validation IA ».
// Maintenir ce fichier synchronisé avec
// frontend/src/features/autorisation-parentale/types.ts (module volontairement autonome).

export type StatutDemande = 'EN_ATTENTE' | 'VALIDEE' | 'REFUSEE';

export type PreStatutIA = 'PRE_VALIDE' | 'A_VERIFIER_MANUELLEMENT';

export interface ResultatPreValidation {
  tuteurOk: boolean;
  enfantOk: boolean;
  dateOk: boolean;
  lieuOk: boolean;
  raison: string;
}

export interface AutorisationParentale {
  id: number;
  adhesionId: number;
  nomFichier: string;
  dateDepot: string; // horodatage ISO 8601
  statutValidation: StatutDemande;
  preStatut: PreStatutIA;
  resultatIA: ResultatPreValidation | null; // null si scan sans couche texte ou si l'IA a échoué
}

export type SourceIA = 'ollama' | 'demo-fallback' | 'scan-sans-texte';

export interface MetaUpload {
  sourceIA: SourceIA;
  modele: string;
  caracteresExtraits: number;
}

export interface ReponseUpload {
  autorisation: AutorisationParentale;
  meta: MetaUpload;
}
