-- ACADEMEY UFAL · esquema de autenticação (PostgreSQL 13+)

CREATE TABLE IF NOT EXISTS cursos (
  id    SERIAL PRIMARY KEY,
  nome  VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS usuarios (
  id            BIGSERIAL PRIMARY KEY,
  nome          VARCHAR(150) NOT NULL,
  matricula     VARCHAR(20)  NOT NULL UNIQUE,          -- UNIQUE já cria índice
  email         VARCHAR(254) NOT NULL,
  senha_hash    VARCHAR(100) NOT NULL,                 -- hash bcrypt (60 caracteres)
  curso_id      INTEGER REFERENCES cursos(id) ON DELETE SET NULL,
  perfil        VARCHAR(20)  NOT NULL DEFAULT 'aluno'
                CHECK (perfil IN ('aluno', 'professor', 'admin')),
  ativo         BOOLEAN      NOT NULL DEFAULT TRUE,
  criado_em     TIMESTAMPTZ  NOT NULL DEFAULT now(),
  ultimo_login  TIMESTAMPTZ
);

-- E-mail único sem diferenciar maiúsculas/minúsculas (também acelera o login)
CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_uq ON usuarios (lower(email));
