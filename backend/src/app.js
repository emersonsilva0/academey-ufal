import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { createAuthRouter } from './auth.js';
import { createAcademicoRouter } from './academico.js';

export function createApp({ db, jwtSecret, frontendOrigin, production = false, trustProxy = false, logger = console }) {
  const app = express();
  if (trustProxy) app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: frontendOrigin, credentials: true }));
  app.use(express.json({ limit: '10kb' }));
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });
  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api', createAuthRouter(db, jwtSecret, production));
  app.use('/api', createAcademicoRouter(db, jwtSecret));
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'JSON inválido.' });
    logger.error('Erro na API:', err.message);
    res.status(500).json({ erro: 'Erro interno. Tente novamente em instantes.' });
  });
  return app;
}
