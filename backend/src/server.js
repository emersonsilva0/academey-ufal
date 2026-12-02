import { createApp } from './app.js';
import { pool } from './db.js';

const { JWT_SECRET, FRONTEND_ORIGIN, DATABASE_URL, PORT = 3000 } = process.env;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('Defina JWT_SECRET no .env com pelo menos 32 caracteres.');
  process.exit(1);
}
if (!DATABASE_URL || !FRONTEND_ORIGIN) {
  console.error('Defina DATABASE_URL e FRONTEND_ORIGIN no .env.');
  process.exit(1);
}

const app = createApp({ db: pool, jwtSecret: JWT_SECRET, frontendOrigin: FRONTEND_ORIGIN,
  production: process.env.NODE_ENV === 'production', trustProxy: process.env.TRUST_PROXY === '1' });

app.listen(PORT, () => console.log(`API Academey UFAL rodando na porta ${PORT}`));
