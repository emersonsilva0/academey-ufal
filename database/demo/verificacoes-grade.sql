-- Somente leitura. Não exibe senhas, hashes ou tokens.
SELECT u.matricula, u.nome, p.codigo AS periodo, m.status, count(*) AS disciplinas
FROM usuarios u JOIN matriculas m ON m.usuario_id = u.id
JOIN turmas t ON t.id = m.turma_id JOIN periodos_letivos p ON p.id = t.periodo_id
WHERE u.matricula IN ('20260001','20260002')
GROUP BY u.matricula,u.nome,p.codigo,m.status
ORDER BY u.matricula,p.codigo,m.status;

SELECT u.matricula,d.codigo,d.nome,d.creditos,d.carga_horaria,
  t.professor_nome,t.horario,p.codigo AS periodo,m.status,m.nota_final,m.frequencia
FROM usuarios u JOIN matriculas m ON m.usuario_id = u.id
JOIN turmas t ON t.id = m.turma_id JOIN disciplinas d ON d.id = t.disciplina_id
JOIN periodos_letivos p ON p.id = t.periodo_id
WHERE u.matricula IN ('20260001','20260002') AND t.codigo_turma LIKE 'DEMO-%'
ORDER BY u.matricula,d.nome;

SELECT t.codigo_turma,t.vagas_ocupadas,
  (SELECT count(*) FROM matriculas m WHERE m.turma_id=t.id AND m.status='ativa') AS ativas_reais
FROM turmas t WHERE t.codigo_turma LIKE 'DEMO-%'
ORDER BY t.codigo_turma;
