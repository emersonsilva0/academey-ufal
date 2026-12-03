# Academey UFAL — backend

API Node.js/Express. O código está em `backend/src/`, os utilitários em
`backend/scripts/` e os testes em `backend/tests/`. As dependências e comandos
npm ficam na raiz do repositório; o frontend estático não precisa de build.

## Desenvolvimento local

Na raiz:

```powershell
npm ci
Copy-Item .env.example .env
```

Preencha `.env` localmente; preserve o arquivo se já existir. Depois:

```powershell
npm run dev
```

`npm start` usa variáveis já definidas no ambiente (Render/Vercel). Para carregar
`.env` explicitamente sem watch, use `node --env-file=.env backend/src/server.js`.

## Consultas e testes

- `npm test`: testes HTTP com PostgreSQL PGlite isolado; não usa `.env` nem Neon.
- `npm run db:test`: consulta somente leitura no banco indicado pelo `.env`.
- `npm run seed`: seed antigo de autenticação, somente em ambiente de teste
  identificado. Não executá-lo para restaurar ou reiniciar o Neon existente.

Contratos das rotas em [docs/api.md](../docs/api.md). Os arquivos de banco ficam
em [database/](../database/). Não executar scripts de schema como atualização de
uma base existente.

## Publicação

O Render continua com Root Directory vazio (raiz), Build Command `npm ci` e pode
usar Start Command `npm start`. O comando existente também permanece válido:

```text
node scripts/testar-conexao.js && node src/server.js
```

Esses dois arquivos da raiz são entradas de compatibilidade e encaminham para
os arquivos reais em `backend/`. Não colocar `backend` como Root Directory:
`package.json` e `package-lock.json` continuam na raiz.

No Render: `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_ORIGIN` e `NODE_ENV=production`.
A origem do frontend atual é `https://tetetsi-frontend.vercel.app`.
