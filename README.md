# AssoApp — Autorisation parentale & pré-validation IA (Ollama)

Module autonome (démo) pour la gestion des **autorisations parentales** d'une association loi 1901.
Une seule page, fidèle aux maquettes `figma/` (formulaire « Inscription ») :

- La section « 02 Autorisation parentale » n'apparaît que si la date de naissance saisie en section 01 indique un
  **mineur (< 18 ans)** — elle est alors marquée « Obligatoire » et le CTA « Créer mon compte » exige un PDF.
  Le bouton « Créer mon compte » reste **désactivé tant que les deux cases RGPD/CGU ne sont pas cochées**
  (et tant qu'aucun PDF n'est déposé pour un mineur). Majeur = maquette `Création de compte(1).png` (sections 01 / 03).
- Dépôt PDF (5 Mo max, glisser-déposer), téléchargement du modèle (PDF A4 pdf-lib avec champs AcroForm),
  pré-validation instantanée par Ollama (`PRE_VALIDE` / `A_VERIFIER_MANUELLEMENT` + 4 contrôles : tuteur, enfant,
  date, lieu + raison), puis « Choisir un autre fichier » ou « Envoyer quand même au bureau ».

Aucune base de données, aucun fichier écrit sur disque : les autorisations (et les PDF) sont stockées **en mémoire**
uniquement, le temps du processus serveur. Le schéma Prisma pour la production est fourni dans
`backend/prisma/schema.prisma`.

## Lancer la démo (standalone)

```bash
# 1. dépendances
npm run install:all

# 2. terminal 1 — API Express (Node 24 LTS recommandé)
npm run dev:backend        # http://localhost:4000

# 3. terminal 2 — front Vite + React 19 + Tailwind
npm run dev:frontend       # http://localhost:5173  (proxy /api -> :4000)
```

Ouvrir http://localhost:5173, saisir une date de naissance de **mineur** (ex. `08122010` — les « / » sont automatiques)
pour faire apparaître la section « Autorisation parentale », cocher les deux cases, puis tester l'upload avec les
PDF d'exemple du dossier `pdfs/` :

| Fichier | Résultat attendu (pré-validation IA) |
| --- | --- |
| `Sign-Autorisation-Parentale.pdf` (formulaire rempli : DUPONT Jean / DUPONT Lucas / Brest / 10/12/2026) | `PRE_VALIDE` (4/4 contrôles OK — l'ordre « NOM Prénom » est accepté) |
| `FINAL_AutorisationParentale.pdf` (formulaire vide) | `A_VERIFIER_MANUELLEMENT` — tous les champs vides |
| `Autorisation Parentale (Modèle Vierge).pdf` | `A_VERIFIER_MANUELLEMENT` — rien de rempli |
| `Autorisation Parentale (Sans Date).pdf` | `A_VERIFIER_MANUELLEMENT` — date de signature manquante |
| `Autorisation Parentale (Mauvais Enfant).pdf` | `A_VERIFIER_MANUELLEMENT` — nom de l'enfant non conforme au dossier |

> Les PDF remplis via le modèle téléchargé (champs AcroForm) sont lus champ par champ avec
> pdf-lib : pdf.js 1.10 seul ne voit que les étiquettes. Un champ de formulaire vide force
> le contrôle à `false` (garde-fou déterministe, indépendant du modèle).
>
> Le résultat de l'IA est **toujours** combiné (ET logique) avec une vérification déterministe
> des 4 contrôles : noms comparés au dossier attendu (ordre « NOM Prénom » accepté), date de
> signature (hors date de naissance), lieu. Un document avec le mauvais enfant (ex. « MARTIN
> Thomas » au lieu de « Lucas Dupont ») est donc toujours basculé en `A_VERIFIER_MANUELLEMENT`,
> même si le petit modèle local est trop conciliant.

## Ollama (modèle local)

```bash
docker compose up -d       # conteneur Ollama (voir docker-compose.yml)
docker exec assoapp-ollama ollama pull qwen2.5:1.5b
```

Configuration via `backend/.env` (voir `.env.example`) : `OLLAMA_URL`, `OLLAMA_MODEL`, `DEMO_FALLBACK`.
Si Ollama est injoignable et `DEMO_FALLBACK=true` (défaut), l'API renvoie des résultats de démonstration réalistes
calculés à partir du texte extrait — pratique pour une présentation live. Mettre `DEMO_FALLBACK=false` en production.

## Structure (merge-friendly)

```
frontend/src/features/autorisation-parentale/
  types.ts                        # contrat (StatutDemande, PreStatutIA, ResultatPreValidation, AutorisationParentale)
  api.ts                          # client HTTP (fetch)
  utils.ts                        # formatage date JJ/MM/AAAA, calcul d'âge
  AutorisationFeaturePage.tsx     # page unique « Inscription » (fidèle aux maquettes figma/)
  components/AutorisationUploadCard.tsx    # sections 02 (dépôt PDF + résultat IA) et 03 (cases + CTA), fidèles aux maquettes figma/
  components/SectionInfosGenerales.tsx     # section « 01 » fidèle aux maquettes Figma
  components/SectionHeader.tsx, Badges.tsx, styles.ts
backend/src/features/autorisation-parentale/
  types.ts                        # même contrat, côté serveur
  autorisation.store.ts           # store 100 % en mémoire (Map)
  ollama.service.ts               # appel REST Ollama + DEMO_FALLBACK + vérification déterministe
  autorisation.routes.ts          # POST /upload, GET /modele, DELETE /:id
  templateAutorisation.ts         # modèle PDF A4 généré par pdf-lib (champs AcroForm remplissables) :
                                  #   genererModeleAutorisationBytes() -> sert au bouton « Télécharger le PDF » ;
                                  #   generateAutorisationTemplate(path) -> écrit le PDF sur disque (CLI)
backend/src/server.ts             # point d'entrée Express
backend/prisma/schema.prisma      # modèles Prisma (PostgreSQL) pour la production
```

## API

| Méthode | Route | Rôle |
| --- | --- | --- |
| POST | `/api/autorisations/upload` | upload PDF (multipart, champ `file`) + extraction texte (pdf-parse) **+ valeurs des champs AcroForm (pdf-lib)** + pré-validation IA. Champs optionnels : `adhesionId`, `tuteurAttendu`, `enfantAttendu`, `lieuAttendu` |
| GET | `/api/autorisations/modele` | téléchargement du modèle PDF (champs AcroForm remplissables) |
| DELETE | `/api/autorisations/:id` | supprimer un dépôt en mémoire (bouton « Choisir un autre fichier ») |
