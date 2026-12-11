// En-tête de section numéroté, identique aux maquettes Figma (pastille bleu clair + titre gras).
// `obligatoire` affiche une petite pastille ambre (cas mineur : autorisation parentale requise).
export default function SectionHeader({
  numero,
  titre,
  sousTitre,
  obligatoire = false,
}: {
  numero: string;
  titre: string;
  sousTitre?: string;
  obligatoire?: boolean;
}) {
  return (
    <div className="mt-9">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-100 text-[13px] font-bold text-brand-700">
          {numero}
        </span>
        <h2 className="text-[15px] font-bold text-slate-900">{titre}</h2>
        {obligatoire && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
            Obligatoire
          </span>
        )}
      </div>
      {sousTitre && <p className="mt-2 text-[13px] text-slate-600">{sousTitre}</p>}
    </div>
  );
}
