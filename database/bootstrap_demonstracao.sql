-- Somente para preparar os registros base em ambiente de demonstracao novo.
BEGIN;

-- 1. Inserir o Curso de Demonstração
INSERT INTO cursos (nome, creditos_totais)
VALUES ('Ciência da Computação', 180)
ON CONFLICT (nome) DO NOTHING;

-- 2. Inserir o Usuário de Demonstração (Matrícula 20260001)
-- Substitua __HASH_USUARIO_DEMONSTRACAO__ pelo hash gerado localmente no Node.js
DO $$
DECLARE
    v_curso_id INT;
    v_hash_demo VARCHAR(255) := '__HASH_USUARIO_DEMONSTRACAO__';
BEGIN
    SELECT id INTO v_curso_id FROM cursos WHERE nome = 'Ciência da Computação';
    
    IF v_hash_demo = '__HASH_USUARIO_DEMONSTRACAO__' OR LENGTH(v_hash_demo) < 20 THEN
        RAISE EXCEPTION 'Abortado: O hash do usuário de demonstração não foi configurado.';
    END IF;

    INSERT INTO usuarios (nome, matricula, email, senha_hash, curso_id, perfil)
    VALUES ('Aluno de Demonstração', '20260001', 'aluno_demo@example.invalid', v_hash_demo, v_curso_id, 'aluno')
    ON CONFLICT (matricula) DO NOTHING;
END $$;

COMMIT;
