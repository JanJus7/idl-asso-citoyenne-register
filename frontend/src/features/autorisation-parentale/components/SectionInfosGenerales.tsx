import { useState, type ReactNode } from 'react';
import { ChevronDown, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import SectionHeader from './SectionHeader';
import { inputCls, labelCls } from './styles';
import { formaterDateJJMMAAAA } from '../utils';

interface Props {
  prenom: string;
  onPrenomChange: (v: string) => void;
  nom: string;
  onNomChange: (v: string) => void;
  dateNaissance: string;
  onDateNaissanceChange: (v: string) => void;
  age: number | null;
}

export default function SectionInfosGenerales({
  prenom,
  onPrenomChange,
  nom,
  onNomChange,
  dateNaissance,
  onDateNaissanceChange,
  age,
}: Props) {
  const [mdp, setMdp] = useState('');
  const [confirmMdp, setConfirmMdp] = useState('');
  const [voirMdp, setVoirMdp] = useState(false);
  const [voirConfirm, setVoirConfirm] = useState(false);

  const force = mdp.length === 0 ? 0 : mdp.length < 6 ? 1 : mdp.length < 10 ? 2 : 3;
  const libelleRobustesse = ['en attente de saisie', 'faible', 'moyenne', 'forte'][force] ?? 'en attente de saisie';

  return (
    <section>
      <SectionHeader numero="01" titre="Informations générales" />
      <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
        <Champ label="Prénom *">
          <input
            className={inputCls}
            placeholder="Votre prénom"
            autoComplete="given-name"
            value={prenom}
            onChange={(e) => onPrenomChange(e.target.value)}
          />
        </Champ>
        <Champ label="Nom *">
          <input
            className={inputCls}
            placeholder="Votre nom"
            autoComplete="family-name"
            value={nom}
            onChange={(e) => onNomChange(e.target.value)}
          />
        </Champ>
        <Champ label="Numéro de téléphone">
          <input className={inputCls} placeholder="06 12 34 56 78" inputMode="tel" autoComplete="tel" />
        </Champ>
        <Champ
          label="Date de naissance *"
          indice={
            age !== null ? (
              <p></p>
            ) : dateNaissance.length === 10 ? (
              <p className="mt-1.5 text-[12px] font-medium text-red-600">Date invalide.</p>
            ) : undefined
          }
        >
          <input
            className={inputCls}
            placeholder="JJ/MM/AAAA"
            inputMode="numeric"
            value={dateNaissance}
            onChange={(e) => onDateNaissanceChange(formaterDateJJMMAAAA(e.target.value))}
            aria-describedby="indice-date-naissance"
          />
        </Champ>
        <Champ label="Statut social">
          <div className="relative">
            <select className={`${inputCls} appearance-none pr-9 text-slate-500`} defaultValue="">
              <option value="" disabled>
                Choisir votre statut social
              </option>
              <option>Étudiant</option>
              <option>Salarié</option>
              <option>Sans emploi</option>
              <option>Autre</option>
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-900" />
          </div>
        </Champ>
        <Champ label="Adresse e-mail *">
          <div className="relative">
            <Mail size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#655D74]" />
            <input className={`${inputCls} pl-10`} placeholder="vous@exemple.fr" type="email" autoComplete="email" />
          </div>
        </Champ>
        <Champ label="Mot de passe*">
          <div className="relative">
            <Lock size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#655D74]" />
            <input
              className={`${inputCls} pl-10 pr-10`}
              placeholder="Votre mot de passe"
              type={voirMdp ? 'text' : 'password'}
              value={mdp}
              onChange={(e) => setMdp(e.target.value)}
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setVoirMdp((v) => !v)}
              aria-label={voirMdp ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#655D74] transition-colors hover:text-slate-900"
            >
              {voirMdp ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Champ>
        <Champ label="Confirmer mot de passe*">
          <div className="relative">
            <Lock size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#655D74]" />
            <input
              className={`${inputCls} pl-10 pr-10`}
              placeholder="Votre mot de passe"
              type={voirConfirm ? 'text' : 'password'}
              value={confirmMdp}
              onChange={(e) => setConfirmMdp(e.target.value)}
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setVoirConfirm((v) => !v)}
              aria-label={voirConfirm ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#655D74] transition-colors hover:text-slate-900"
            >
              {voirConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Champ>
      </div>
      <div className="mt-2 max-w-75">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`h-1.25 flex-1 rounded-full ${i < force ? 'bg-violet-300' : 'bg-slate-200'}`} />
          ))}
        </div>
        <p className="mt-1.5 text-[12px] text-slate-500">Robustesse : {libelleRobustesse}</p>
      </div>
    </section>
  );
}

function Champ({ label, children, indice }: { label: string; children: ReactNode; indice?: ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="mt-1.5">{children}</div>
      {indice}
    </div>
  );
}