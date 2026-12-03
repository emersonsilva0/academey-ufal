# Academey UFAL — API

GET /api/health é público e responde à disponibilidade HTTP. POST /api/login recebe login, senha e lembrar opcional. POST /api/logout remove o cookie de sessão.

### Rotas autenticadas

Enviar cookie `academey_token` (HttpOnly, emitido pelo login) ou
`Authorization: Bearer <token>`. Nunca colocar o token em URL. A API verifica
HS256, expiração e conta ativa; a identidade vem exclusivamente do JWT.

| Método e rota | Resposta 200 |
| --- | --- |
| `GET /api/me` | `{ usuario: { nome, matricula, curso } }` |
| `GET /api/disciplinas` | `{ disciplinas: [...] }` |
| `GET /api/notas` | `{ notas: [...] }` |

Disciplinas e notas aceitam filtros opcionais `periodo` (código, ex. `2025.2`)
e `status` (`ativa`, `aprovada`, `reprovada`, `cancelada`). Não aceitam
`usuario_id`: cada conta consulta apenas suas próprias matrículas. Sem registros,
retornam lista vazia. Filtros inválidos retornam 400; sessão inválida, expirada,
conta inativa ou inexistente retorna 401; falha de banco retorna 500 genérico.
Respostas da API usam `Cache-Control: private, no-store`.

Cada item contém `matricula_id` e `turma_id` como strings (BIGINT), código,
nome, créditos, carga horária, código da turma, professor, horário, período e
situação. Notas acrescenta `nota_final` e `frequencia`, números ou `null`.
`null` não equivale a zero. Não calcula AB1/AB2, médias ou aprovação automática.

Não exige alteração de schema nem novo seed no Neon. Usa as tabelas já previstas
em `database/schema.sql`; `database/legacy/schema-login.sql` é o esquema antigo de login e
não é suficiente sozinho para essas consultas. Não execute nenhum desses scripts
para substituir o banco existente. O seed já aplicado tem um histórico aprovado
para o aluno principal; ofertas ainda não matriculadas não aparecem como cursadas.


O token expira em duas horas. O logout remove o cookie sem revogar JWTs já emitidos.
