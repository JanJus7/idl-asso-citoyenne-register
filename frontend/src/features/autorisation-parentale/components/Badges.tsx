import { CircleCheck, CircleX, Clock, TriangleAlert } from 'lucide-react';
import { LIBELLES_PRE_STATUT, LIBELLES_STATUT, type PreStatutIA, type StatutDemande } from '../types';

export function BadgePreStatut({ preStatut }: { preStatut: PreStatutIA }) {
  const preValide = preStatut === 'PRE_VALIDE';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        preValide ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
      }`}
    >
      {preValide ? <CircleCheck size={14} /> : <TriangleAlert size={14} />}
      {LIBELLES_PRE_STATUT[preStatut]}
    </span>
  );
}

export function BadgeStatut({ statut }: { statut: StatutDemande }) {
  const classe =
    statut === 'VALIDEE'
      ? 'bg-green-100 text-green-800'
      : statut === 'REFUSEE'
        ? 'bg-red-100 text-red-800'
        : 'bg-slate-100 text-slate-700';
  const Icone = statut === 'VALIDEE' ? CircleCheck : statut === 'REFUSEE' ? CircleX : Clock;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${classe}`}>
      <Icone size={14} />
      {LIBELLES_STATUT[statut]}
    </span>
  );
}
