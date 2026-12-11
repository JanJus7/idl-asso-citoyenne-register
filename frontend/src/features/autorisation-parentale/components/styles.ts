// Classes Tailwind communes, calibrées sur les écrans Figma (figma/Création de compte.png).

export const inputCls =
  'h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100';

export const labelCls = 'block text-[13px] font-semibold text-slate-900';

// Bouton bleu clair (ex. « Télécharger le PDF », « Choisir un fichier » sur les maquettes).
export const boutonClairCls =
  'inline-flex shrink-0 items-center gap-2 rounded-md bg-brand-100 px-3 py-2 text-[13px] font-semibold text-brand-700 transition-colors hover:bg-brand-200';

// Bouton bleu clair pleine largeur non cliquable (état « fichier »).
export const boutonSecondaireCls =
  'inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] font-semibold text-slate-700 transition-colors hover:bg-slate-50';

// Grand bouton primaire bleu nuit (ex. « Créer mon compte → » sur les maquettes).
export const boutonNavyCls =
  'flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-900 text-[15px] font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50';

// Petit bouton primaire bleu nuit (actions du panneau de résultat).
export const boutonNavyPetitCls =
  'inline-flex items-center gap-2 rounded-md bg-brand-900 px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-50';

// Ligne encadrée façon maquette (modèle PDF, sélecteur de fichier).
export const ligneCls = 'flex items-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-3';
