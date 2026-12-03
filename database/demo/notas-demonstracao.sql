-- Executar DEPOIS de privado/seed-grade-neon.sql, no mesmo banco.
-- Dados inteiramente fictícios: 4 aprovadas e 2 reprovadas por aluno (66,7%).
-- Referência apenas da demonstração: aprovação por nota >= 7 e frequência >= 75%.
-- Não representa o regulamento oficial da UFAL.
-- Convenção do resumo fictício: CR ponderado por carga horária de TODAS as
-- tentativas encerradas com nota, inclusive reprovações. Créditos aprovados
-- são contados uma vez por disciplina. Não altera o histórico anterior.
BEGIN;

DO $$
DECLARE
  v_alvo RECORD;
  v_atual RECORD;
  v_usuario RECORD;
  v_quantidade INTEGER;
  v_periodo_id INTEGER;
  v_ocupadas INTEGER;
  v_cr NUMERIC(4,2);
  v_creditos INTEGER;
BEGIN
  SELECT count(*) INTO v_quantidade FROM periodos_letivos WHERE ativo;
  IF v_quantidade <> 1 THEN
    RAISE EXCEPTION 'Esperado exatamente um período ativo. Confira a carga das disciplinas.';
  END IF;
  SELECT id INTO v_periodo_id FROM periodos_letivos WHERE ativo;

  IF NOT EXISTS (SELECT 1 FROM usuarios u JOIN cursos c ON c.id=u.curso_id
    WHERE lower(u.matricula)='20260002' AND u.nome='Bruno Oliveira'
      AND lower(u.email)='bruno.oliveira.demo@example.invalid'
      AND u.ativo AND u.perfil='aluno' AND c.nome='Ciência da Computação') THEN
    RAISE EXCEPTION 'Conta fictícia do Bruno não encontrada. Execute primeiro a carga das disciplinas.';
  END IF;

  FOR v_alvo IN SELECT * FROM (VALUES
    ('20260001','DEMO-ES',  'aprovada', 8.20,92.00),
    ('20260001','DEMO-TC',  'aprovada', 7.40,88.00),
    ('20260001','DEMO-BD',  'aprovada', 8.70,95.00),
    ('20260001','DEMO-TG',  'aprovada', 7.00,80.00),
    ('20260001','DEMO-IHC', 'reprovada',5.60,85.00),
    ('20260001','DEMO-EP',  'reprovada',4.80,82.00),
    ('20260002','DEMO-SD',  'aprovada', 8.00,90.00),
    ('20260002','DEMO-COMP','aprovada', 7.30,86.00),
    ('20260002','DEMO-RC',  'aprovada', 9.10,96.00),
    ('20260002','DEMO-PDI', 'aprovada', 7.60,88.00),
    ('20260002','DEMO-GP',  'reprovada',5.20,83.00),
    ('20260002','DEMO-EMPS','reprovada',6.00,89.00)
  ) AS notas(matricula,turma,status,nota,frequencia)
  LOOP
    SELECT count(*) INTO v_quantidade
    FROM matriculas m JOIN usuarios u ON u.id=m.usuario_id
    JOIN cursos c ON c.id=u.curso_id JOIN turmas t ON t.id=m.turma_id
    WHERE lower(u.matricula)=v_alvo.matricula AND u.ativo AND u.perfil='aluno'
      AND c.nome='Ciência da Computação' AND t.codigo_turma=v_alvo.turma
      AND t.periodo_id=v_periodo_id;
    IF v_quantidade <> 1 THEN
      RAISE EXCEPTION 'Matrícula de demonstração ausente ou ambígua: aluno %, turma %. Nada será aplicado.',
        v_alvo.matricula,v_alvo.turma;
    END IF;

    SELECT m.id,m.status,m.nota_final,m.frequencia,t.id AS turma_id,t.vagas_ocupadas
      INTO v_atual FROM matriculas m JOIN usuarios u ON u.id=m.usuario_id
      JOIN turmas t ON t.id=m.turma_id
      WHERE lower(u.matricula)=v_alvo.matricula AND t.codigo_turma=v_alvo.turma
        AND t.periodo_id=v_periodo_id FOR UPDATE OF m,t;

    -- Não sobrescreve uma nota ou situação cadastrada depois por outra rotina.
    IF NOT (v_atual.status='ativa' AND v_atual.nota_final IS NULL AND v_atual.frequencia IS NULL)
       AND NOT (v_atual.status=v_alvo.status AND v_atual.nota_final IS NOT DISTINCT FROM v_alvo.nota
         AND v_atual.frequencia IS NOT DISTINCT FROM v_alvo.frequencia) THEN
      RAISE EXCEPTION 'Aluno %, turma % já tem resultados diferentes. Revise antes de sobrescrever.',
        v_alvo.matricula,v_alvo.turma;
    END IF;

    SELECT count(*) INTO v_ocupadas FROM matriculas WHERE turma_id=v_atual.turma_id AND status='ativa';
    IF v_ocupadas <> v_atual.vagas_ocupadas THEN
      RAISE EXCEPTION 'Contador de vagas inconsistente na turma %. Revise primeiro.',v_alvo.turma;
    END IF;

    IF v_atual.status='ativa' THEN
      UPDATE matriculas SET nota_final=v_alvo.nota,frequencia=v_alvo.frequencia,
        status=v_alvo.status,atualizado_em=now() WHERE id=v_atual.id;
      UPDATE turmas SET vagas_ocupadas=(
        SELECT count(*) FROM matriculas WHERE turma_id=v_atual.turma_id AND status='ativa'
      ) WHERE id=v_atual.turma_id;
    END IF;
  END LOOP;

  -- Atualiza somente os resumos derivados das duas contas fictícias.
  FOR v_usuario IN SELECT id FROM usuarios WHERE lower(matricula) IN ('20260001','20260002')
  LOOP
    SELECT COALESCE(round(sum(m.nota_final*d.carga_horaria)/NULLIF(sum(d.carga_horaria),0),2),0)
      INTO v_cr FROM matriculas m JOIN turmas t ON t.id=m.turma_id
      JOIN disciplinas d ON d.id=t.disciplina_id
      WHERE m.usuario_id=v_usuario.id AND m.status IN ('aprovada','reprovada') AND m.nota_final IS NOT NULL;
    SELECT COALESCE(sum(d.creditos),0) INTO v_creditos FROM disciplinas d
      WHERE d.id IN (SELECT t.disciplina_id FROM matriculas m JOIN turmas t ON t.id=m.turma_id
        WHERE m.usuario_id=v_usuario.id AND m.status='aprovada');
    INSERT INTO aluno_resumos(usuario_id,cr,creditos_concluidos)
      VALUES (v_usuario.id,v_cr,v_creditos)
      ON CONFLICT (usuario_id) DO UPDATE SET cr=EXCLUDED.cr,
        creditos_concluidos=EXCLUDED.creditos_concluidos,atualizado_em=now()
      WHERE aluno_resumos.cr IS DISTINCT FROM EXCLUDED.cr
        OR aluno_resumos.creditos_concluidos IS DISTINCT FROM EXCLUDED.creditos_concluidos;
  END LOOP;
END $$;

COMMIT;

-- Deve retornar seis resultados, quatro aprovações e duas reprovações por aluno.
SELECT u.matricula,count(*) AS disciplinas,
  count(*) FILTER (WHERE m.status='aprovada') AS aprovadas,
  count(*) FILTER (WHERE m.status='reprovada') AS reprovadas,
  round(100.0*count(*) FILTER (WHERE m.status='aprovada')/count(*),1) AS percentual_aprovacao
FROM usuarios u JOIN matriculas m ON m.usuario_id=u.id
JOIN turmas t ON t.id=m.turma_id JOIN periodos_letivos p ON p.id=t.periodo_id
WHERE u.matricula IN ('20260001','20260002') AND t.codigo_turma LIKE 'DEMO-%' AND p.ativo
GROUP BY u.matricula ORDER BY u.matricula;
