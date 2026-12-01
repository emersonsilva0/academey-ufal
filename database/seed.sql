-- Carga academica da revisao aplicada por Emerson, com hash substituido por marcador.
-- Nao reaplicar no Neon atual para reiniciar testes. Nao e script de reset.
BEGIN;

DO $$
DECLARE
    v_curso_id INT;
    v_usuario_id BIGINT;
    v_usuario_aux_id BIGINT;
    v_usuario_aux_curso_id INT;
    v_periodo_2025_2_id INT;
    v_periodo_2026_1_id INT;
    v_periodo_2026_2_id INT;
    v_disc_tsi001_id INT;
    v_disc_tsi002_id INT;
    v_disc_tsi003_id INT;
    v_disc_tsi004_id INT;
    v_turma_passada_id BIGINT;
    v_turma_a_id BIGINT;
    v_turma_b_id BIGINT;
    v_turma_d_id BIGINT;
    v_turma_e_id BIGINT;
    v_turma_f_id BIGINT;
    v_turma_a_horario VARCHAR(80);
    v_turma_b_horario VARCHAR(80);
    v_turma_d_horario VARCHAR(80);
    v_turma_e_horario VARCHAR(80);
    v_turma_e_vagas INT;
    v_turma_e_vagas_ocupadas INT;
    
    -- MARCADOR OBRIGATÓRIO: Substitua pelo hash gerado via Node.js local
    v_hash_bcrypt_aux VARCHAR(255) := '__SUBSTITUIR_POR_HASH_BCRYPT_GERADO_LOCALMENTE__';
BEGIN

    -- 0. Validação do Marcador de Hash Bcrypt (Trava de Segurança)
    IF v_hash_bcrypt_aux = '__SUBSTITUIR_POR_HASH_BCRYPT_GERADO_LOCALMENTE__' OR LENGTH(v_hash_bcrypt_aux) < 20 THEN
        RAISE EXCEPTION 'Abortado: O marcador v_hash_bcrypt_aux não foi substituído por um hash bcrypt válido gerado localmente.';
    END IF;

    -- 1. Validar e identificar explicitamente o curso base
    SELECT id INTO v_curso_id FROM cursos WHERE nome = 'Ciência da Computação';
    IF v_curso_id IS NULL THEN
        RAISE EXCEPTION 'Abortado: Curso "Ciência da Computação" não encontrado no banco.';
    END IF;

    -- 2. Localizar a matrícula de demonstração '20260001' e validar o vínculo com Ciência da Computação
    SELECT id INTO v_usuario_id FROM usuarios WHERE lower(matricula) = lower('20260001') AND curso_id = v_curso_id;
    IF v_usuario_id IS NULL THEN
        RAISE EXCEPTION 'Abortado: Usuário com matrícula "20260001" vinculado ao curso ID=% não foi localizado.', v_curso_id;
    END IF;

    -- 3. Inserir ou Mapear Períodos Letivos
    INSERT INTO periodos_letivos (codigo, ativo, matricula_inicio, matricula_fim)
    VALUES 
        ('2025.2', FALSE, NOW() - INTERVAL '6 months', NOW() - INTERVAL '5 months'),
        ('2026.1', TRUE,  NOW() - INTERVAL '1 day',    NOW() + INTERVAL '10 days'),
        ('2026.2', FALSE, NOW() + INTERVAL '5 months', NOW() + INTERVAL '6 months')
    ON CONFLICT (codigo) DO NOTHING;

    SELECT id INTO v_periodo_2025_2_id FROM periodos_letivos WHERE codigo = '2025.2';
    SELECT id INTO v_periodo_2026_1_id FROM periodos_letivos WHERE codigo = '2026.1';
    SELECT id INTO v_periodo_2026_2_id FROM periodos_letivos WHERE codigo = '2026.2';

    -- 4. Inserir ou Mapear Catálogo de Disciplinas
    INSERT INTO disciplinas (codigo, nome, creditos, carga_horaria, curso_id)
    VALUES 
        ('TSI001', 'Programação 1', 4, 60, v_curso_id),
        ('TSI002', 'Programação 2', 4, 60, v_curso_id),
        ('TSI003', 'Banco de Dados', 4, 60, v_curso_id),
        ('TSI004', 'Tópicos em TSI', 4, 60, v_curso_id)
    ON CONFLICT (codigo) DO NOTHING;

    SELECT id INTO v_disc_tsi001_id FROM disciplinas WHERE codigo = 'TSI001' AND curso_id = v_curso_id;
    SELECT id INTO v_disc_tsi002_id FROM disciplinas WHERE codigo = 'TSI002' AND curso_id = v_curso_id;
    SELECT id INTO v_disc_tsi003_id FROM disciplinas WHERE codigo = 'TSI003' AND curso_id = v_curso_id;
    SELECT id INTO v_disc_tsi004_id FROM disciplinas WHERE codigo = 'TSI004' AND curso_id = v_curso_id;

    IF v_disc_tsi001_id IS NULL OR v_disc_tsi002_id IS NULL OR v_disc_tsi003_id IS NULL OR v_disc_tsi004_id IS NULL THEN
        RAISE EXCEPTION 'Abortado: Uma ou mais disciplinas do catálogo não estão vinculadas ao curso ID=%.', v_curso_id;
    END IF;

    -- 5. Inserir Pré-requisitos
    INSERT INTO disciplina_pre_requisitos (disciplina_id, pre_requisito_id)
    VALUES 
        (v_disc_tsi002_id, v_disc_tsi001_id),
        (v_disc_tsi004_id, v_disc_tsi002_id)
    ON CONFLICT DO NOTHING;

    -- 6. Histórico Cursado (2025.2): Politica de Vagas: vagas_ocupadas = 0 pois a matrícula está 'aprovada' (não 'ativa')
    INSERT INTO turmas (disciplina_id, periodo_id, codigo_turma, professor_nome, horario, vagas, vagas_ocupadas)
    VALUES (v_disc_tsi001_id, v_periodo_2025_2_id, 'A', 'Prof. Histórico', '24M12', 30, 0)
    ON CONFLICT (disciplina_id, periodo_id, codigo_turma) DO NOTHING;

    SELECT id INTO v_turma_passada_id FROM turmas 
    WHERE disciplina_id = v_disc_tsi001_id AND periodo_id = v_periodo_2025_2_id AND codigo_turma = 'A';

    INSERT INTO matriculas (usuario_id, turma_id, status, nota_final, frequencia)
    VALUES (v_usuario_id, v_turma_passada_id, 'aprovada', 8.50, 90.00)
    ON CONFLICT (usuario_id, turma_id) DO NOTHING;

    INSERT INTO aluno_resumos (usuario_id, cr, creditos_concluidos)
    VALUES (v_usuario_id, 8.50, 4)
    ON CONFLICT (usuario_id) DO NOTHING;

    -- 7. Turmas para os Testes no Período Vigente (2026.1)
    INSERT INTO turmas (disciplina_id, periodo_id, codigo_turma, professor_nome, horario, vagas, vagas_ocupadas)
    VALUES (v_disc_tsi002_id, v_periodo_2026_1_id, 'A', 'Prof. Alexandre', '24M12', 30, 0)
    ON CONFLICT (disciplina_id, periodo_id, codigo_turma) DO NOTHING;

    INSERT INTO turmas (disciplina_id, periodo_id, codigo_turma, professor_nome, horario, vagas, vagas_ocupadas)
    VALUES (v_disc_tsi003_id, v_periodo_2026_1_id, 'B', 'Prof. Salviano', '24M12', 30, 0)
    ON CONFLICT (disciplina_id, periodo_id, codigo_turma) DO NOTHING;

    INSERT INTO turmas (disciplina_id, periodo_id, codigo_turma, professor_nome, horario, vagas, vagas_ocupadas)
    VALUES (v_disc_tsi004_id, v_periodo_2026_1_id, 'D', 'Prof. Josué', '35M34', 30, 0)
    ON CONFLICT (disciplina_id, periodo_id, codigo_turma) DO NOTHING;

    -- 8. Validação Estrita e Inserção do Usuário Auxiliar
    SELECT id, curso_id INTO v_usuario_aux_id, v_usuario_aux_curso_id FROM usuarios WHERE lower(matricula) = lower('20269999');

    IF v_usuario_aux_id IS NOT NULL AND v_usuario_aux_curso_id <> v_curso_id THEN
        RAISE EXCEPTION 'Abortado: A matrícula auxiliar "20269999" já existe e está vinculada a outro curso (ID=%).', v_usuario_aux_curso_id;
    END IF;

    IF v_usuario_aux_id IS NULL THEN
        INSERT INTO usuarios (nome, matricula, email, senha_hash, curso_id)
        VALUES ('Aluno Auxiliar Vagas', '20269999', 'aluno_auxiliar_vagas@example.invalid', v_hash_bcrypt_aux, v_curso_id);
        
        SELECT id INTO v_usuario_aux_id FROM usuarios WHERE lower(matricula) = lower('20269999');
    END IF;

    -- Turma E: Lotada para Testes (vagas = 1, vagas_ocupadas = 1 por matrícula 'ativa')
    INSERT INTO turmas (disciplina_id, periodo_id, codigo_turma, professor_nome, horario, vagas, vagas_ocupadas)
    VALUES (v_disc_tsi003_id, v_periodo_2026_1_id, 'E', 'Prof. Emerson', '35M34', 1, 1)
    ON CONFLICT (disciplina_id, periodo_id, codigo_turma) DO NOTHING;

    SELECT id INTO v_turma_e_id FROM turmas 
    WHERE disciplina_id = v_disc_tsi003_id AND periodo_id = v_periodo_2026_1_id AND codigo_turma = 'E';

    INSERT INTO matriculas (usuario_id, turma_id, status)
    VALUES (v_usuario_aux_id, v_turma_e_id, 'ativa')
    ON CONFLICT (usuario_id, turma_id) DO NOTHING;

    -- Turma F em 2026.2 (Janela Fechada)
    INSERT INTO turmas (disciplina_id, periodo_id, codigo_turma, professor_nome, horario, vagas, vagas_ocupadas)
    VALUES (v_disc_tsi002_id, v_periodo_2026_2_id, 'F', 'Prof. Alexandre', '24M12', 30, 0)
    ON CONFLICT (disciplina_id, periodo_id, codigo_turma) DO NOTHING;

    -- 9. Validações Efetivas de Horários e Capacidade das Turmas de Teste
    SELECT id, horario INTO v_turma_a_id, v_turma_a_horario FROM turmas WHERE disciplina_id = v_disc_tsi002_id AND periodo_id = v_periodo_2026_1_id AND codigo_turma = 'A';
    SELECT id, horario INTO v_turma_b_id, v_turma_b_horario FROM turmas WHERE disciplina_id = v_disc_tsi003_id AND periodo_id = v_periodo_2026_1_id AND codigo_turma = 'B';
    SELECT id, horario INTO v_turma_d_id, v_turma_d_horario FROM turmas WHERE disciplina_id = v_disc_tsi004_id AND periodo_id = v_periodo_2026_1_id AND codigo_turma = 'D';
    SELECT id, horario, vagas, vagas_ocupadas INTO v_turma_e_id, v_turma_e_horario, v_turma_e_vagas, v_turma_e_vagas_ocupadas FROM turmas WHERE disciplina_id = v_disc_tsi003_id AND periodo_id = v_periodo_2026_1_id AND codigo_turma = 'E';

    IF v_turma_a_horario <> '24M12' THEN
        RAISE EXCEPTION 'Abortado Incompatibilidade: Turma A (TSI002) deveria ter horário "24M12", mas foi encontrado "%".', v_turma_a_horario;
    END IF;

    IF v_turma_b_horario <> '24M12' THEN
        RAISE EXCEPTION 'Abortado Incompatibilidade: Turma B (TSI003) deveria ter horário "24M12" para teste de choque, mas foi encontrado "%".', v_turma_b_horario;
    END IF;

    IF v_turma_d_horario <> '35M34' THEN
        RAISE EXCEPTION 'Abortado Incompatibilidade: Turma D (TSI004) deveria ter horário "35M34", mas foi encontrado "%".', v_turma_d_horario;
    END IF;

    IF v_turma_e_horario <> '35M34' OR v_turma_e_vagas <> 1 OR v_turma_e_vagas_ocupadas <> 1 THEN
        RAISE EXCEPTION 'Abortado Incompatibilidade: Turma E (TSI003) inconsistente para teste de vagas lotadas (vagas=%, ocupadas=%, horario="%").', v_turma_e_vagas, v_turma_e_vagas_ocupadas, v_turma_e_horario;
    END IF;

END $$;

COMMIT;
