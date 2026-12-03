import { Router } from 'express';
import { z } from 'zod';
import { requireSession } from './session.js';

const filtrosSchema = z.object({
  periodo: z.string().trim().min(1).max(20).optional(),
  status: z.enum(['ativa', 'cancelada', 'aprovada', 'reprovada']).optional(),
}).strict();

// A identidade vem exclusivamente do JWT validado, nunca de um ID enviado pelo cliente.
const SQL_MATRICULAS = `
  SELECT m.id::text AS matricula_id, t.id::text AS turma_id,
         d.codigo, d.nome, d.creditos, d.carga_horaria,
         t.codigo_turma, t.professor_nome AS professor, t.horario,
         p.codigo AS periodo, m.status, m.nota_final, m.frequencia
  FROM matriculas m
  JOIN turmas t ON t.id = m.turma_id
  JOIN disciplinas d ON d.id = t.disciplina_id
  JOIN periodos_letivos p ON p.id = t.periodo_id
  WHERE m.usuario_id = $1
    AND ($2::text IS NULL OR p.codigo = $2)
    AND ($3::text IS NULL OR m.status = $3)
  ORDER BY p.codigo DESC, d.nome, t.codigo_turma, m.id`;

export function createAcademicoRouter(db, secret) {
  const router = Router();
  router.use(requireSession(db, secret));
  router.get('/me', (req, res) => {
    const { nome, matricula, curso } = req.usuario;
    res.json({ usuario: { nome, matricula, curso } });
  });

  for (const recurso of ['disciplinas', 'notas']) {
    router.get('/' + recurso, async (req, res, next) => {
      const filtros = filtrosSchema.safeParse(req.query);
      if (!filtros.success) return res.status(400).json({ erro: 'Filtros inválidos. Use periodo e/ou status.' });
      try {
        const { periodo, status } = filtros.data;
        const { rows } = await db.query(SQL_MATRICULAS, [String(req.usuario.id), periodo ?? null, status ?? null]);
        const registros = rows.map(({ nota_final, frequencia, ...disciplina }) => recurso === 'notas'
          ? { ...disciplina, nota_final: nota_final === null ? null : Number(nota_final),
            frequencia: frequencia === null ? null : Number(frequencia) }
          : disciplina);
        res.json({ [recurso]: registros });
      } catch (error) { next(error); }
    });
  }
  return router;
}
