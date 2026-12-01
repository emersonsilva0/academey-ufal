import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import authRouter from './auth.js';

const { JWT_SECRET, FRONTEND_ORIGIN, DATABASE_URL, PORT = 3000 } = process.env;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('Defina JWT_SECRET no .env com pelo menos 32 caracteres.');
  process.exit(1);
}
if (!DATABASE_URL || !FRONTEND_ORIGIN) {
  console.error('Defina DATABASE_URL e FRONTEND_ORIGIN no .env.');
  process.exit(1);
}

const app = express();
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: FRONTEND_ORIGIN, credentials: true }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api', authRouter);

// JSON malformado vira 400 em vez de stack trace.
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'JSON inválido.' });
  console.error(err);
  res.status(500).json({ erro: 'Erro interno.' });
});

app.listen(PORT, () => console.log(`API ACADEMEY rodando na porta ${PORT}`));
