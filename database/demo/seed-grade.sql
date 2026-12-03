-- Dados fictícios adicionais. Não executa schema.sql nem reinicia o banco.
-- 6 disciplinas ativas para 20260001 e 6 para Bruno (20260002).
-- Preserva o histórico e o usuário auxiliar. ACE4 e ACE6 não entram nesta carga.
-- Convenção de demonstração: carga total = CH semanal * 15; créditos = CH semanal.
-- Professores e horários abaixo são fictícios.
BEGIN;

DO $$
DECLARE
  v_hash_bruno TEXT := '__HASH_BCRYPT_BRUNO__';
  v_curso_id INTEGER;
  v_aluno_id BIGINT;
  v_bruno_id BIGINT;
  v_periodo_id INTEGER;
  v_disciplina_id INTEGER;
  v_turma_id BIGINT;
  v_destino_id BIGINT;
  v_quantidade INTEGER;
  v_ocupadas INTEGER;
  v_capacidade INTEGER;
  v_matriculas_ativas INTEGER;
  v_alvo RECORD;
BEGIN
  IF v_hash_bruno !~ '^\$2[aby]\$(0[4-9]|[12][0-9]|3[01])\$[./A-Za-z0-9]{53}$' THEN
    RAISE EXCEPTION 'Configure v_hash_bruno com um hash bcrypt real de 60 caracteres.';
  END IF;

  SELECT u.id, u.curso_id INTO v_aluno_id, v_curso_id
    FROM usuarios u JOIN cursos c ON c.id = u.curso_id
    WHERE lower(u.matricula) = '20260001' AND u.ativo AND u.perfil = 'aluno'
      AND c.nome = 'Ciência da Computação' FOR UPDATE OF u;
  IF v_aluno_id IS NULL THEN
    RAISE EXCEPTION 'Aluno 20260001 ativo de Ciência da Computação não encontrado. Nenhuma alteração aplicada.';
  END IF;

  SELECT count(*) INTO v_quantidade FROM periodos_letivos WHERE ativo;
  IF v_quantidade <> 1 THEN
    RAISE EXCEPTION 'É necessário exatamente um período letivo ativo; encontrados: %.', v_quantidade;
  END IF;
  SELECT id INTO v_periodo_id FROM periodos_letivos WHERE ativo;

  SELECT id INTO v_bruno_id FROM usuarios WHERE lower(matricula) = '20260002' FOR UPDATE;
  IF v_bruno_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE id = v_bruno_id
      AND nome = 'Bruno Oliveira' AND lower(email) = 'bruno.oliveira.demo@example.invalid'
      AND curso_id = v_curso_id AND perfil = 'aluno' AND ativo) THEN
      RAISE EXCEPTION 'Matrícula 20260002 já pertence a outro cadastro. Não será substituída.';
    END IF;
    -- Não redefine a senha em reexecuções.
  ELSE
    IF EXISTS (SELECT 1 FROM usuarios WHERE lower(email) = 'bruno.oliveira.demo@example.invalid') THEN
      RAISE EXCEPTION 'E-mail fictício do Bruno já utilizado. Não será substituído.';
    END IF;
    INSERT INTO usuarios (nome, matricula, email, senha_hash, curso_id, perfil)
      VALUES ('Bruno Oliveira', '20260002', 'bruno.oliveira.demo@example.invalid', v_hash_bruno, v_curso_id, 'aluno')
      RETURNING id INTO v_bruno_id;
  END IF;

  -- Se houver outras matrículas ativas, não as apaga para forçar o total de seis.
  IF EXISTS (
    SELECT 1 FROM matriculas m JOIN turmas t ON t.id = m.turma_id
    WHERE m.usuario_id IN (v_aluno_id,v_bruno_id) AND m.status = 'ativa'
      AND t.periodo_id = v_periodo_id
      AND t.codigo_turma NOT IN ('DEMO-ES','DEMO-TC','DEMO-BD','DEMO-TG','DEMO-IHC','DEMO-EP',
        'DEMO-SD','DEMO-COMP','DEMO-RC','DEMO-PDI','DEMO-GP','DEMO-EMPS')
  ) THEN
    RAISE EXCEPTION 'Há outras matrículas ativas no período. Revise-as antes de distribuir seis disciplinas; nada será apagado.';
  END IF;

  FOR v_alvo IN SELECT * FROM (VALUES
    (1,'ES','Engenharia de Software',4,'Profa. Camila Rocha','24M12'),
    (1,'TC','Teoria da Computação',4,'Prof. André Nascimento','35M12'),
    (1,'BD','Banco de Dados',4,'Prof. Rafael Lima','24M34'),
    (1,'TG','Teoria dos Grafos',3,'Profa. Juliana Alves','6M123'),
    (1,'IHC','Interface Humano Computador',2,'Profa. Beatriz Mendes','3M34'),
    (1,'EP','Estatística e Probabilidade',3,'Prof. Paulo Almeida','5M345'),
    (2,'SD','Sistemas Distribuídos',4,'Profa. Renata Costa','24M12'),
    (2,'COMP','Compiladores',4,'Prof. Marcelo Azevedo','35M12'),
    (2,'RC','Redes de Computadores',4,'Prof. Diego Santos','24M34'),
    (2,'PDI','Processamento Digital de Imagens',3,'Profa. Lívia Martins','6M123'),
    (2,'GP','Gerência de Projetos',2,'Prof. Henrique Barros','3M34'),
    (2,'EMPS','Empreendedorismo em Software',2,'Profa. Clara Fernandes','5M34')
  ) AS grade(aluno, codigo, nome, horas_semanais, professor, horario)
  LOOP
    v_destino_id := CASE WHEN v_alvo.aluno = 1 THEN v_aluno_id ELSE v_bruno_id END;

    -- Reutiliza a disciplina existente do curso (Banco de Dados pode ser TSI003).
    SELECT count(*) INTO v_quantidade FROM disciplinas
      WHERE curso_id = v_curso_id AND lower(nome) = lower(v_alvo.nome);
    IF v_quantidade > 1 THEN
      RAISE EXCEPTION 'Há disciplinas duplicadas por nome: %. Revise o catálogo.', v_alvo.nome;
    END IF;
    SELECT id INTO v_disciplina_id FROM disciplinas
      WHERE curso_id = v_curso_id AND lower(nome) = lower(v_alvo.nome);
    IF v_disciplina_id IS NULL THEN
      IF EXISTS (SELECT 1 FROM disciplinas WHERE codigo = v_alvo.codigo) THEN
        RAISE EXCEPTION 'Código % já utilizado por outra disciplina. Nenhum cadastro será sobrescrito.', v_alvo.codigo;
      END IF;
      INSERT INTO disciplinas (codigo,nome,creditos,carga_horaria,curso_id)
        VALUES (v_alvo.codigo,v_alvo.nome,v_alvo.horas_semanais,v_alvo.horas_semanais*15,v_curso_id)
        RETURNING id INTO v_disciplina_id;
    ELSIF NOT EXISTS (SELECT 1 FROM disciplinas WHERE id = v_disciplina_id
      AND creditos = v_alvo.horas_semanais AND carga_horaria = v_alvo.horas_semanais*15) THEN
      RAISE EXCEPTION 'Carga horária/créditos existentes diferentes em %. Revise antes de continuar.', v_alvo.nome;
    END IF;

    INSERT INTO turmas (disciplina_id,periodo_id,codigo_turma,professor_nome,horario,vagas,vagas_ocupadas)
      VALUES (v_disciplina_id,v_periodo_id,'DEMO-'||v_alvo.codigo,v_alvo.professor,v_alvo.horario,30,0)
      ON CONFLICT (disciplina_id,periodo_id,codigo_turma) DO NOTHING;
    SELECT id,vagas_ocupadas,vagas INTO v_turma_id,v_ocupadas,v_capacidade FROM turmas
      WHERE disciplina_id = v_disciplina_id AND periodo_id = v_periodo_id
        AND codigo_turma = 'DEMO-'||v_alvo.codigo FOR UPDATE;

    SELECT count(*) INTO v_matriculas_ativas FROM matriculas WHERE turma_id = v_turma_id AND status = 'ativa';
    IF v_ocupadas <> v_matriculas_ativas THEN
      RAISE EXCEPTION 'Contador de vagas inconsistente na turma %. Nada será ajustado silenciosamente.', v_turma_id;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM matriculas WHERE usuario_id = v_destino_id AND turma_id = v_turma_id) THEN
      IF v_ocupadas >= v_capacidade THEN RAISE EXCEPTION 'Turma % sem vagas.', v_turma_id; END IF;
      INSERT INTO matriculas (usuario_id,turma_id,status) VALUES (v_destino_id,v_turma_id,'ativa');
      UPDATE turmas SET vagas_ocupadas = vagas_ocupadas + 1 WHERE id = v_turma_id;
    END IF;
    -- Reexecução preserva notas, frequência e eventual cancelamento/aprovação.
  END LOOP;
END $$;

COMMIT;
