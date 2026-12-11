// Formate la saisie de la date de naissance en JJ/MM/AAAA au fil de la frappe :
// seuls les chiffres sont conservés et les « / » sont insérés automatiquement.
export function formaterDateJJMMAAAA(saisie: string): string {
  const chiffres = saisie.replace(/\D/g, '').slice(0, 8);
  if (chiffres.length <= 2) return chiffres;
  if (chiffres.length <= 4) return `${chiffres.slice(0, 2)}/${chiffres.slice(2)}`;
  return `${chiffres.slice(0, 2)}/${chiffres.slice(2, 4)}/${chiffres.slice(4)}`;
}

// Calcule l'âge à partir d'une date au format JJ/MM/AAAA.
// Retourne null si la saisie est incomplète ou invalide.
export function calculerAgeDepuisJJMMAAAA(s: string): number | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s.trim());
  if (!m) return null;
  const jour = Number(m[1]);
  const mois = Number(m[2]);
  const annee = Number(m[3]);
  if (annee < 1900 || mois < 1 || mois > 12 || jour < 1 || jour > 31) return null;
  const maintenant = new Date();
  const naissance = new Date(annee, mois - 1, jour);
  if (naissance.getTime() > maintenant.getTime()) return null; // date future
  let age = maintenant.getFullYear() - annee;
  const diffMois = maintenant.getMonth() - (mois - 1);
  if (diffMois < 0 || (diffMois === 0 && maintenant.getDate() < jour)) age -= 1;
  return age;
}
