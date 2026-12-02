// Teste SOMENTE LEITURA da conexão com o banco. Não altera nada.
// Uso: npm run db:test
import { pool } from '../src/db.js';

try {
  const agora = await pool.query('SELECT now() AS agora, current_database() AS banco');
  console.log(`Conectado ao banco "${agora.rows[0].banco}". Hora do servidor: ${agora.rows[0].agora.toISOString()}`);

  const tabelas = await pool.query(
    `SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name IN ('usuarios', 'cursos')`,
  );
  const achadas = tabelas.rows.map((r) => r.table_name);
  for (const t of ['usuarios', 'cursos']) {
    console.log(`${achadas.includes(t) ? 'OK     ' : 'FALTANDO'} tabela ${t}`);
  }

  if (achadas.includes('usuarios')) {
    const { rows } = await pool.query('SELECT count(*)::int AS total FROM usuarios');
    console.log(`Usuários cadastrados: ${rows[0].total}`);
  }
} catch (err) {
  console.error('Falha na conexão:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
