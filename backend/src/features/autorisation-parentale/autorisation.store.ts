import type { AutorisationParentale } from './types.js';

let seq = 0;
const enregistrements = new Map<number, AutorisationParentale>();

export function creer(donnees: Omit<AutorisationParentale, 'id'>): AutorisationParentale {
  seq += 1;
  const enregistrement: AutorisationParentale = { id: seq, ...donnees };
  enregistrements.set(enregistrement.id, enregistrement);
  return enregistrement;
}

export function supprimer(id: number): boolean {
  return enregistrements.delete(id);
}
