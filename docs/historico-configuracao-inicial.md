# Registro histórico — configuração anterior à organização

Os caminhos e pendências abaixo refletem etapas anteriores. Para a configuração atual, consulte o README da raiz.

# Academy UFAL API

API Node.js e Express para autenticação e consulta de disciplinas, notas finais e frequência do aluno autenticado.

Requisitos locais: Node.js 20.6 ou superior, npm e acesso a um banco PostgreSQL de desenvolvimento isolado. O banco usado nesta etapa é o Neon.

## Arquivos do banco

- `schema.sql`: cria as tabelas `cursos` e `usuarios`, suas restrições e o índice de e-mail.
- `scripts/seed.js`: insere um curso e um usuário fictícios para desenvolvimento.
- `.env.example`: modelo das variáveis de ambiente; não contém as configurações privadas da equipe.

## Configuração local

Na pasta da API, instale as dependências e copie o exemplo de configuração:

```powershell
npm install
Copy-Item .env.example .env
```

Se já existir um `.env`, preserve-o e não execute a cópia por cima dele. No painel do Neon, selecione o projeto, a branch e o banco de desenvolvimento corretos; em **Connect**, obtenha a conexão e preencha `DATABASE_URL` no `.env` local. Para iniciar a API, configure também `JWT_SECRET` com pelo menos 32 caracteres e `FRONTEND_ORIGIN` com a origem do frontend, conforme o exemplo. Mantenha a configuração de TLS fornecida pelo Neon.

Não cole valores de ambiente em mensagens, documentação ou commits. O `.gitignore` ignora `.env` e suas variantes, mas não remove arquivos já rastreados nem impede a sincronização por outros serviços. Para acesso de outro integrante, conceda acesso ao ambiente ou compartilhe os dados por um canal seguro; cada pessoa configura seu próprio ambiente.

## Aplicar o esquema em banco novo

1. Confirme que o projeto, branch e banco são de desenvolvimento e não contêm dados que precisem ser preservados. No SQL Editor do Neon, confira o banco selecionado e execute:

   ```sql
   SELECT current_database() AS banco, 1 AS conexao_ok;
   SELECT table_name FROM information_schema.tables
   WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
   ORDER BY table_name;
   ```

2. Em um banco novo e vazio, cole e execute o conteúdo de `schema.sql` no editor do Neon. O arquivo cria `cursos`, `usuarios` e um índice único de e-mail sem distinguir maiúsculas e minúsculas.
3. Execute novamente a consulta de tabelas para confirmar sua criação. `IF NOT EXISTS` evita criar objetos com o mesmo nome, mas não atualiza ou valida estruturas antigas; não trate o arquivo como migração para banco existente.

## Inserir e verificar dados fictícios

Confirme que o `.env` local aponta para o banco de desenvolvimento pretendido e que o esquema foi aplicado. Antes de inserir, confira as contagens no SQL Editor:

```sql
SELECT (SELECT count(*) FROM public.cursos) AS cursos,
       (SELECT count(*) FROM public.usuarios) AS usuarios;
```

Com o banco de desenvolvimento identificado e vazio, execute na pasta da API:

```powershell
npm run seed
```

Repita a consulta de contagem: em um banco inicialmente vazio, espera-se um curso e um usuário. Para conferir se o usuário está ativo e vinculado a um curso, sem mostrar informações pessoais ou credenciais:

```sql
SELECT count(*) AS usuarios_ativos_com_curso
FROM public.usuarios u
JOIN public.cursos c ON c.id = u.curso_id
WHERE u.ativo = true;
```

O seed usa uma transação e tenta revertê-la em caso de erro. Ao repetir, não altera um curso de mesmo nome e não redefine a senha de um usuário existente; um conflito de matrícula ou e-mail impede a inserção do usuário e gera um aviso. Se houver conflito no usuário, o curso ainda pode ser criado. Um aviso de conflito não comprova que o usuário existente corresponde ao de demonstração; confira o destino e os dados antes de testar.

Para obter o acesso fictício localmente, consulte os valores de matrícula e senha definidos em `scripts/seed.js` no seu próprio ambiente. Eles são apenas para desenvolvimento e não devem ser copiados para documentação, histórico, mensagens ou logs. Em caso de conflito, a senha existente pode ser diferente, pois o seed não a redefine.

## Integração da API e testes

Após configurar as variáveis, inicie com `npm run dev`. A rota `GET /api/health` responde à disponibilidade HTTP da API, mas não testa o banco. Para o login, use `POST /api/login` com `login`, `senha` e, opcionalmente, `lembrar`. Teste o usuário fictício válido e uma credencial inválida; confira os códigos e mensagens sem registrar a resposta contendo token ou cookie. Campos inválidos devem ser testados separadamente. O frontend precisa enviar `credentials: 'include'` quando usar o cookie.

O logout é `POST /api/logout`. A limpeza do cookie não demonstra revogação de tokens já emitidos. O comportamento do cookie `SameSite=Strict` entre origens e a integração de frontend precisam ser verificados no ambiente escolhido.

## Registro histórico da etapa inicial

Emerson informou a aplicação dos três comandos do esquema e forneceu metadados compatíveis com o arquivo. No Neon de desenvolvimento configurado localmente, `SELECT 1` funcionou; as tabelas estavam vazias antes do seed. Após a execução, foram observados um curso e um usuário ativo com curso vinculado. A repetição do seed preservou o hash existente e as contagens. A associação do endpoint ao projeto informado depende da configuração relatada por Emerson.

A API respondeu localmente em verificação anterior sem banco funcional; a validação de campos vazios e a resposta de logout foram exercitadas nessa condição. Login válido e inválido via HTTP com Neon, frontend, rollback por falha e conflito por e-mail ainda não foram testados. A definição e implementação dos dados da home estão pendentes. O driver emitiu um aviso sobre mudança futura na interpretação de modos SSL; avaliar antes de atualizar a dependência.


## Frontend e consultas acadêmicas

O frontend em `frontend/` usa login, logout e consultas autenticadas da API.
A demonstração fictícia permanece separada em `?demo=1`. Configuração de Vercel
(pasta frontend) e Render (raiz) em `frontend/README.md`.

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
em `database/schema.sql`; o `schema.sql` da raiz é o esquema antigo de login e
não é suficiente sozinho para essas consultas. Não execute nenhum desses scripts
para substituir o banco existente. O seed já aplicado tem um histórico aprovado
para o aluno principal; ofertas ainda não matriculadas não aparecem como cursadas.

### Testes locais

```powershell
npm ci
npm test
```

A suíte executa o DDL completo em PostgreSQL embutido (PGlite, dependência de
desenvolvimento) com dados fictícios isolados, iniciando a aplicação Express em
porta aleatória. Não usa `.env`, rede externa ou o Neon. Verifica login/cookie,
perfil, JWT inválido/expirado, isolamento entre alunos, conta inativa, filtros,
listas vazias, notas nulas e zero, ausência de alterações em matrículas/vagas,
logout e tratamento de falha de banco. Não comprova o estado atual do Neon nem
o transporte de cookies no deployment: conferir após a publicação.

Logout remove o cookie, sem revogação de tokens previamente emitidos; a validade
máxima permanece de duas horas. As novas rotas são somente de consulta.
