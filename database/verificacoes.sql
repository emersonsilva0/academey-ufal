-- Consultas somente de leitura. Nao consomem a sequencia de protocolos.
-- Execute no banco de desenvolvimento identificado antes de interpretar os resultados.
SELECT current_database() AS banco, 1 AS conexao_ok;

SELECT 'usuarios' AS tabela, count(*) AS total FROM public.usuarios
UNION ALL SELECT 'cursos', count(*) FROM public.cursos
UNION ALL SELECT 'password_reset_tokens', count(*) FROM public.password_reset_tokens
UNION ALL SELECT 'periodos_letivos', count(*) FROM public.periodos_letivos
UNION ALL SELECT 'disciplinas', count(*) FROM public.disciplinas
UNION ALL SELECT 'disciplina_pre_requisitos', count(*) FROM public.disciplina_pre_requisitos
UNION ALL SELECT 'turmas', count(*) FROM public.turmas
UNION ALL SELECT 'matriculas', count(*) FROM public.matriculas
UNION ALL SELECT 'aluno_resumos', count(*) FROM public.aluno_resumos
UNION ALL SELECT 'requerimentos', count(*) FROM public.requerimentos
UNION ALL SELECT 'outbox_jobs', count(*) FROM public.outbox_jobs
UNION ALL SELECT 'boletins_pdf', count(*) FROM public.boletins_pdf;

-- Resultado esperado: nenhuma linha com coerente = false.
SELECT t.id AS turma_id, t.codigo_turma, t.vagas,
       t.vagas_ocupadas AS registradas, count(m.id) AS matriculas_ativas_reais,
       t.vagas_ocupadas = count(m.id) AS coerente
FROM public.turmas t
LEFT JOIN public.matriculas m ON m.turma_id = t.id AND m.status = 'ativa'
GROUP BY t.id, t.codigo_turma, t.vagas, t.vagas_ocupadas ORDER BY t.id;

SELECT t.id AS turma_id, p.codigo AS periodo, p.ativo AS periodo_ativo,
       d.codigo AS disciplina, t.codigo_turma, t.horario, t.vagas_ocupadas, t.vagas
FROM public.turmas t JOIN public.periodos_letivos p ON p.id = t.periodo_id
JOIN public.disciplinas d ON d.id = t.disciplina_id
ORDER BY p.codigo, d.codigo, t.codigo_turma;

-- A validade da janela muda com a passagem do tempo.
SELECT codigo, ativo, matricula_inicio, matricula_fim,
       ativo AND now() BETWEEN matricula_inicio AND matricula_fim AS janela_aberta_agora
FROM public.periodos_letivos ORDER BY codigo;

SELECT d.codigo AS disciplina, pre.codigo AS pre_requisito
FROM public.disciplina_pre_requisitos r
JOIN public.disciplinas d ON d.id = r.disciplina_id
JOIN public.disciplinas pre ON pre.id = r.pre_requisito_id ORDER BY d.codigo;

SELECT m.usuario_id, d.codigo AS disciplina, p.codigo AS periodo,
       m.status, m.nota_final, m.frequencia
FROM public.matriculas m JOIN public.turmas t ON t.id = m.turma_id
JOIN public.disciplinas d ON d.id = t.disciplina_id
JOIN public.periodos_letivos p ON p.id = t.periodo_id ORDER BY m.id;

-- Resumo ficticio; sua presenca nao comprova recalculo pelo worker.
SELECT usuario_id, cr, creditos_concluidos FROM public.aluno_resumos ORDER BY usuario_id;

SELECT indexname, indexdef FROM pg_indexes
WHERE schemaname = 'public' AND indexname IN ('usuarios_email_uq', 'usuarios_matricula_lower_uq');
SELECT column_name, character_maximum_length, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'requerimentos' AND column_name = 'protocolo';
SELECT last_value, is_called FROM public.requerimento_protocolo_seq;

SELECT count(*) AS grupos_matricula_duplicados FROM (
 SELECT lower(matricula) FROM public.usuarios GROUP BY lower(matricula) HAVING count(*) > 1
) duplicidades;
