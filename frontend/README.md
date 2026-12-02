# Academey UFAL — frontend

HTML/CSS/JavaScript inspirado no Figma da equipe. Login, conta, disciplinas,
notas finais e frequência são consultados na API. O modo `?demo=1` continua
separado, com dados fictícios e sem chamadas à API.

## Integração

- `POST /api/login` valida matrícula/e-mail e senha; o cookie é HttpOnly.
- `GET /api/me` recupera a conta ao atualizar a página.
- `GET /api/disciplinas` carrega as disciplinas das matrículas do aluno.
- `GET /api/notas` carrega nota final e frequência das mesmas matrículas.
- `POST /api/logout` remove o cookie e limpa os dados exibidos.

O cliente não salva JWT em localStorage/sessionStorage. Todas as chamadas usam
`credentials: 'include'`. O `vercel.json` encaminha `/api/*` ao Render, mantendo
as chamadas do navegador na mesma origem. Erros de consulta mostram uma opção
para tentar novamente; sessão inválida retorna ao login. A API verifica a
assinatura, a expiração e o usuário ativo a cada consulta.

Uma disciplina só aparece se existir matrícula desse aluno no banco. O catálogo
de turmas ofertadas não é uma lista de matrículas. Notas ausentes aparecem como
"Não lançada"; zero continua zero. Não há AB1/AB2 nem cálculo de média, pois o
esquema atual guarda somente nota final e frequência percentual.

## Vercel e Render

No projeto de frontend da Vercel, selecione a branch aprovada, Root Directory
`frontend` e preset `Other`. Não há build nem dependências de frontend. A saída
é o próprio diretório (`.`). Não cadastre DATABASE_URL ou JWT_SECRET aqui.

No Render, mantenha a raiz do repositório e as variáveis privadas do backend.
Configure `FRONTEND_ORIGIN=https://tetetsi-frontend.vercel.app`, sem barra final.
Após incorporar a branch à main, aguarde os dois deploys. A API nova deve estar
disponível antes de validar as consultas acadêmicas no frontend novo.

## Conferência

1. Entrar com a conta de testes da equipe: consultar seus próprios registros.
2. Abrir Disciplinas: buscar por nome/código e filtrar situação.
3. Abrir Notas: distinguir nota final zero de não lançada, e frequência ausente.
4. Atualizar: recuperar a conta via `/api/me` enquanto o cookie estiver válido.
5. Sair: limpar dados e voltar ao login.
6. Conta sem matrículas: lista vazia, sem substituir por exemplos fictícios.
7. Explorar demonstração: exemplos identificados, sem consultar o banco.

Testes locais automatizados da API: na raiz, `npm ci` e `npm test`. Usam
PostgreSQL embutido (PGlite), o DDL de `database/schema.sql` e dados isolados.
Não dependem de `.env`, não acessam o Neon e não aplicam seed no ambiente real.
