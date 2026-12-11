import type { ReponseUpload } from './types';

async function fetchJson<T>(entree: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const res = await fetch(entree, init);
  if (!res.ok) {
    let message = `Erreur HTTP ${res.status}`;
    try {
      const corps = (await res.json()) as { error?: string };
      if (corps.error) message = corps.error;
    } catch {
      // réponse non JSON : on garde le message HTTP générique
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export interface DonneesAttenduesForm {
  tuteur?: string;
  enfant?: string;
  lieu?: string;
}

export function uploaderAutorisation(
  fichier: File,
  attendu: DonneesAttenduesForm = {},
  adhesionId = 1,
): Promise<ReponseUpload> {
  const form = new FormData();
  form.append('file', fichier);
  form.append('adhesionId', String(adhesionId));
  if (attendu.tuteur?.trim()) form.append('tuteurAttendu', attendu.tuteur.trim());
  if (attendu.enfant?.trim()) form.append('enfantAttendu', attendu.enfant.trim());
  if (attendu.lieu?.trim()) form.append('lieuAttendu', attendu.lieu.trim());
  return fetchJson<ReponseUpload>('/api/autorisations/upload', { method: 'POST', body: form });
}

export function supprimerAutorisation(id: number): Promise<{ ok: boolean }> {
  return fetchJson<{ ok: boolean }>(`/api/autorisations/${id}`, { method: 'DELETE' });
}

export function urlModelePdf(): string {
  return '/api/autorisations/modele';
}