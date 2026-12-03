// Cria dados fictícios de autenticação. Use somente em banco de desenvolvimento.
import bcrypt from 'bcrypt';
import { pool } from '../src/db.js';

const SENHA_DEMO = 'academey123';

let client;

try {
  const hash = await bcrypt.hash(SENHA_DEMO, 12);
  client = await pool.connect();
  await client.query('BEGIN');

  await client.query(
    'INSERT INTO cursos (nome) VALUES ($1) ON CONFLICT (nome) DO NOTHING',
    ['Ciência da Computação'],
  );
  const curso = await client.query('SELECT id FROM cursos WHERE nome = $1', [
    'Ciência da Computação',
  ]);
  const usuario = await client.query(
    `INSERT INTO usuarios (nome, matricula, email, senha_hash, curso_id)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT DO NOTHING
     RETURNING id`,
    ['Ana Beatriz', '20260001', 'ana.beatriz@academey.local', hash, curso.rows[0].id],
  );
  await client.query('COMMIT');
  console.log(usuario.rowCount ? 'Seed concluído: usuário fictício inserido.' : 'Seed concluído: usuário não inserido devido a conflito existente.');
} catch (err) {
  if (client) await client.query('ROLLBACK').catch(() => {});
  console.error('Falha ao executar seed; transação revertida quando possível.');
  process.exitCode = 1;
} finally {
  if (client) client.release();
  await pool.end();
}
