import { pathToFileURL } from 'node:url';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { routerAutorisations } from './features/autorisation-parentale/autorisation.routes.js';
import {
  OLLAMA_MODEL,
  OLLAMA_URL,
  demoFallbackActif,
} from './features/autorisation-parentale/ollama.service.js';

const app = express();
app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.use('/api/autorisations', routerAutorisations);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route introuvable.' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[assoapp] erreur interne :', err);
  res.status(500).json({ error: 'Erreur interne du serveur.' });
});

export default app;

// N'écoute que si le fichier est exécuté directement (node dist/server.js / tsx src/server.ts),
// ce qui permet de l'importer dans des tests sans ouvrir de port.
const estPrincipal = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (estPrincipal) {
  const PORT = Number.parseInt(process.env.PORT ?? '4000', 10);
  app.listen(PORT, () => {
    console.log(`[assoapp] API démarrée sur http://localhost:${PORT}`);
    console.log(`[assoapp] Ollama : ${OLLAMA_URL} (modèle « ${OLLAMA_MODEL} ») — DEMO_FALLBACK=${demoFallbackActif()}`);
  });
}
