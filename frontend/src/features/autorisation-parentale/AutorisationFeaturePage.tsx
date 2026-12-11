import { useState } from 'react';
import AutorisationUploadCard from './components/AutorisationUploadCard';
import SectionInfosGenerales from './components/SectionInfosGenerales';
import { calculerAgeDepuisJJMMAAAA } from './utils';

export default function AutorisationFeaturePage() {
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [dateNaissance, setDateNaissance] = useState('');

  const age = calculerAgeDepuisJJMMAAAA(dateNaissance);
  const estMineur = age !== null && age < 16;
  const numeroFinal = estMineur ? '03' : '02';
  const nomCompletEnfant = [prenom.trim(), nom.trim()].filter(Boolean).join(' ');

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 antialiased">
      <main className="mx-auto grid w-full max-w-360 gap-10 px-6 py-8 sm:px-10 lg:grid-cols-[minmax(0,620px)_minmax(0,1fr)] lg:items-start lg:gap-14 lg:px-15 lg:py-10">
        <section className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="h-9.5 w-9.5 rounded-[10px] bg-brand-900" aria-hidden="true" />
            <span className="text-[22px] font-extrabold tracking-tight">AssoApp</span>
          </div>

          <h1 className="mt-10 text-[40px] font-extrabold leading-[1.08] tracking-tight">Inscription</h1>
          <p className="mt-2 text-[15px] text-slate-600">Inscrivez-vous pour rejoindre votre association.</p>

          <SectionInfosGenerales
            prenom={prenom}
            onPrenomChange={setPrenom}
            nom={nom}
            onNomChange={setNom}
            dateNaissance={dateNaissance}
            onDateNaissanceChange={setDateNaissance}
            age={age}
          />
          <AutorisationUploadCard
            mineur={estMineur}
            numeroFinal={numeroFinal}
            enfantSaisi={nomCompletEnfant}
          />

          <p className="mt-10 text-[13px] text-slate-500">© 2026 CodeTech</p>
        </section>

        <aside className="flex min-h-75 flex-col justify-center rounded-3xl bg-brand-900 p-10 lg:sticky lg:top-10 lg:h-[calc(100vh-80px)] lg:p-14">
          <h2 className="text-[40px] font-extrabold leading-[1.15] text-white lg:text-[46px]">
            Rejoindre la vie de l'association
          </h2>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-blue-100/90">
            Des adhésions aux décisions, retrouvez tout ce qui fait vivre votre association.
          </p>
        </aside>
      </main>
    </div>
  );
}