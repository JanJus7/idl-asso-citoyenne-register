import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CircleCheck,
  CloudUpload,
  FileText,
  LoaderCircle,
  RotateCcw,
  Send,
  TriangleAlert,
  X,
} from 'lucide-react';
import { supprimerAutorisation, uploaderAutorisation, urlModelePdf } from '../api';
import { BadgePreStatut, BadgeStatut } from './Badges';
import SectionHeader from './SectionHeader';
import {
  boutonClairCls,
  boutonNavyCls,
  boutonNavyPetitCls,
  boutonSecondaireCls,
  ligneCls,
} from './styles';
import { ELEMENTS_VERIFIES, type ReponseUpload } from '../types';

const TAILLE_MAX_OCTETS = 5 * 1024 * 1024; // 5 Mo

interface Props {
  mineur: boolean;
  numeroFinal: string;
  enfantSaisi?: string;
}

export default function AutorisationUploadCard({ mineur, numeroFinal, enfantSaisi }: Props) {
  const [fichier, setFichier] = useState<File | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [reponse, setReponse] = useState<ReponseUpload | null>(null);
  const [envoye, setEnvoye] = useState(false);
  const [noteInfo, setNoteInfo] = useState<string | null>(null);
  const [glisser, setGlisser] = useState(false);
  const [secondesEcoulees, setSecondesEcoulees] = useState(0);
  const [rgpd, setRgpd] = useState(false);
  const [cgu, setCgu] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!mineur) {
      setFichier(null);
      setReponse(null);
      setErreur(null);
      setNoteInfo(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  }, [mineur]);

  useEffect(() => {
    if (!enCours) {
      setSecondesEcoulees(0);
      return;
    }
    const debut = Date.now();
    const id = window.setInterval(() => setSecondesEcoulees(Math.floor((Date.now() - debut) / 1000)), 250);
    return () => window.clearInterval(id);
  }, [enCours]);

  const choisirFichier = useCallback((f: File | null | undefined) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setErreur('Format non supporté : déposez un fichier PDF.');
      return;
    }
    if (f.size > TAILLE_MAX_OCTETS) {
      setErreur('Fichier trop volumineux : 5 Mo maximum.');
      return;
    }
    setErreur(null);
    setReponse(null);
    setEnvoye(false);
    setNoteInfo(null);
    setFichier(f);
  }, []);

const envoyer = useCallback(async () => {
    if (enCours) return;
    if (!fichier) {
      return;
    }
    setEnCours(true);
    setErreur(null);
    setNoteInfo(null);
    try {
      const rep = await uploaderAutorisation(fichier, { enfant: enfantSaisi });
      setReponse(rep);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Erreur inconnue lors de l'envoi.");
    } finally {
      setEnCours(false);
    }
  }, [fichier, enCours, mineur, enfantSaisi]);

  const recommencer = useCallback(async () => {
    const id = reponse?.autorisation.id;
    if (id !== undefined) {
      try {
        await supprimerAutorisation(id);
      } catch {
        // si la suppression échoue, le document reste visible côté bureau
      }
    }
    setReponse(null);
    setFichier(null);
    setErreur(null);
    setEnvoye(false);
    if (inputRef.current) inputRef.current.value = '';
  }, [reponse]);

  const resultat = reponse?.autorisation.resultatIA ?? null;
  const preValide = reponse?.autorisation.preStatut === 'PRE_VALIDE';
  const manquants = resultat ? ELEMENTS_VERIFIES.filter((e) => !resultat[e.cle]) : [];

  return (
    <>
      {mineur && (
        <section>
          <SectionHeader
            numero="02"
            titre="Autorisation parentale"
            sousTitre="Joignez le document d'autorisation signé par un parent ou un responsable légal."
            obligatoire
          />
          <div className="mt-4 space-y-3">
            <div className={`${ligneCls} justify-between`}>
              <span className="text-[14px] font-medium text-slate-800">Modèle d'autorisation parentale</span>
              <a href={urlModelePdf()} download="Modele-Autorisation-Parentale.pdf" className={boutonClairCls}>
                Télécharger le PDF
              </a>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setGlisser(true);
              }}
              onDragLeave={() => setGlisser(false)}
              onDrop={(e) => {
                e.preventDefault();
                setGlisser(false);
                choisirFichier(e.dataTransfer.files?.[0]);
              }}
              className={`${ligneCls} transition-colors ${
                glisser ? 'border-dashed border-brand-600 bg-brand-50' : ''
              }`}
            >
              <label className={`${boutonClairCls} cursor-pointer`}>
                <CloudUpload size={16} />
                Choisir un fichier
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => choisirFichier(e.target.files?.[0])}
                />
              </label>
              <span className="flex min-w-0 items-center gap-2 text-[13px] text-slate-500">
                {fichier ? (
                  <>
                    <FileText size={16} className="shrink-0 text-brand-700" />
                    <span className="truncate font-medium text-slate-700">{fichier.name}</span>
                    <span className="shrink-0 text-slate-400">
                      ({Math.max(1, Math.round(fichier.size / 1024))} Ko)
                    </span>
                  </>
                ) : (
                  'Aucun fichier sélectionné'
                )}
              </span>
            </div>
          </div>

          {erreur && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
              <TriangleAlert size={16} className="mt-0.5 shrink-0" />
              <span>{erreur}</span>
            </div>
          )}

          {reponse && (
            <div
              className={`mt-4 rounded-lg border p-4 ${
                preValide ? 'border-green-300 bg-green-50' : 'border-amber-300 bg-amber-50'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <BadgePreStatut preStatut={reponse.autorisation.preStatut} />
                <span className="break-all text-[13px] font-medium text-slate-700">
                  {reponse.autorisation.nomFichier}
                </span>
              </div>

              {resultat ? (
                <>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {ELEMENTS_VERIFIES.map((e) => {
                      const ok = resultat[e.cle];
                      return (
                        <li key={e.cle} className="flex items-center gap-2 text-[13px]">
                          {ok ? (
                            <CircleCheck size={16} className="shrink-0 text-green-600" />
                          ) : (
                            <X size={16} className="shrink-0 text-red-600" />
                          )}
                          <span
                            className={
                              ok ? 'text-slate-700' : 'font-semibold text-red-700 line-through decoration-red-300'
                            }
                          >
                            {e.libelle}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  {manquants.length > 0 && (
                    <p className="mt-2.5 text-[13px] font-semibold text-amber-800">
                      Il manque : {manquants.map((m) => m.libelle.toLowerCase()).join(', ')}.
                    </p>
                  )}
                  <div className="mt-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-[13px] text-slate-700">
                    <span className="font-semibold">Analyse de l'IA :</span> {resultat.raison}
                  </div>
                </>
              ) : (
                <p className="mt-3 flex items-start gap-2 text-[13px] text-amber-800">
                  <TriangleAlert size={16} className="mt-0.5 shrink-0" />
                  Aucune couche texte exploitable dans ce PDF (scan ou image) : la pré-validation IA n'a pas pu être
                  effectuée, le dossier passera en vérification manuelle.
                </p>
              )}

              <p className="mt-3 text-[12px] text-slate-500">
                {reponse.meta.sourceIA === 'ollama' &&
                  `Pré-validation réalisée par Ollama (modèle ${reponse.meta.modele}).`}
                {reponse.meta.sourceIA === 'demo-fallback' &&
                  'Ollama indisponible : résultat de démonstration (DEMO_FALLBACK=true).'}
                {reponse.meta.sourceIA === 'scan-sans-texte' &&
                  `Texte extrait : ${reponse.meta.caracteresExtraits} caractère(s) — seuil minimum (20) non atteint.`}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {preValide ? (
                  <>
                    <p className="w-full text-[13px] font-medium text-green-800">
                      Document pré-validé par l'IA — en attente de validation par un membre du bureau.
                    </p>
                    <button type="button" onClick={() => void recommencer()} className={boutonSecondaireCls}>
                      <RotateCcw size={16} />
                      Nouveau dépôt
                    </button>
                  </>
                ) : envoye ? (
                  <>
                    <p className="flex w-full flex-wrap items-center gap-2 text-[13px] font-medium text-slate-700">
                      Document envoyé au bureau — <BadgeStatut statut="EN_ATTENTE" /> en attente de décision.
                    </p>
                    <button type="button" onClick={() => void recommencer()} className={boutonSecondaireCls}>
                      <RotateCcw size={16} />
                      Nouveau dépôt
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => void recommencer()} className={boutonSecondaireCls}>
                      <RotateCcw size={16} />
                      Choisir un autre fichier
                    </button>
                    <button type="button" onClick={() => setEnvoye(true)} className={boutonNavyPetitCls}>
                      <Send size={16} />
                      Envoyer quand même au bureau
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      <section>
        <SectionHeader numero={numeroFinal} titre="Finaliser l'inscription" />
        <div className="mt-4 space-y-2.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-slate-700">
            <input
              type="checkbox"
              checked={rgpd}
              onChange={(e) => setRgpd(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-900"
            />
            J'ai lu la politique de confidentialité sur la collecte de mes données personnelles (RGPD).
          </label>
          <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-slate-700">
            <input
              type="checkbox"
              checked={cgu}
              onChange={(e) => setCgu(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-900"
            />
            J'accepte les conditions d'utilisation d'AssoApp.
          </label>
        </div>
        <button
          type="button"
          onClick={() => void envoyer()}
          disabled={enCours || !rgpd || !cgu || (mineur && !fichier)}
          className={`${boutonNavyCls} mt-5`}
        >
          {enCours ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Analyse du PDF par l'IA en cours…{secondesEcoulees > 0 ? ` ${secondesEcoulees} s` : ''}
            </>
          ) : (
            <>
              Créer mon compte
              <ArrowRight size={18} />
            </>
          )}
        </button>
        {noteInfo && (
          <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-center text-[13px] text-slate-700">
            {noteInfo}
          </p>
        )}
      </section>
    </>
  );
}