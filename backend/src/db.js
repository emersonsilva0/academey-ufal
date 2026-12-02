import pg from 'pg';

const { DATABASE_URL } = process.env;

// Banco local (localhost / 127.0.0.1) não usa SSL. Neon e qualquer banco remoto exigem.
function hostDaUrl(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}
const ehLocal = ['localhost', '127.0.0.1', '::1'].includes(hostDaUrl(DATABASE_URL));

// Pool reutiliza conexões em vez de abrir uma por requisição.
export const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  ssl: ehLocal ? false : { rejectUnauthorized: true }, // Neon usa certificado válido
  max: 10,
  idleTimeoutMillis: 30_000,
  // O Neon suspende o banco quando fica parado; a 1ª conexão pode levar alguns segundos.
  connectionTimeoutMillis: 15_000,
});

pool.on('error', (err) => console.error('Erro inesperado no pool do PostgreSQL:', err.message));
