# Academey UFAL

Portal acadêmico da disciplina Tópicos em Sistemas de Informação: frontend
estático na Vercel, API Node.js/Express no Render e PostgreSQL no Neon.

## Estrutura

```text
academey-ufal/
├── backend/
│   ├── src/            # API, autenticação e consultas acadêmicas
│   ├── scripts/        # Conexão e seed de desenvolvimento
│   └── tests/          # Testes HTTP com PostgreSQL isolado
├── frontend/           # Interface, estilos e proxy da API
├── database/
│   ├── schema.sql      # DDL completo; somente para banco novo
│   ├── demo/           # Grade e resultados fictícios incrementais
│   └── legacy/         # Schema antigo de login, para referência
├── docs/               # Contratos e registros históricos
├── src/server.js       # Entrada de compatibilidade da publicação
├── scripts/testar-conexao.js  # Entrada de compatibilidade do Render
├── .env.example        # Modelo sem credenciais
├── package.json        # Comandos e dependências da API
└── package-lock.json
```

Os arquivos da raiz em `src/` e `scripts/` só encaminham para `backend/`.
Mantêm válidos os comandos de publicação já configurados. O código da API está
concentrado em `backend/src/`.

## Executar e testar

Na raiz: `npm ci`. Copie `.env.example` para `.env` apenas se não existir e
preencha as variáveis localmente. Use `npm run dev` para desenvolvimento.

`npm test` executa 20 testes HTTP e de inicialização com PostgreSQL PGlite em memória, sem `.env`,
sem usar o Neon e sem alterar dados reais. `npm run db:test` é a consulta de
conexão somente leitura que usa o `.env` configurado.

## Publicação atual

| Componente | Configuração |
| --- | --- |
| Frontend Vercel | Root Directory `frontend`, preset Other, sem build |
| Backend Render | Root Directory vazio (raiz), Build `npm ci` |
| Inicialização da API | `npm start` ou o comando existente com as entradas de compatibilidade |
| Banco Neon | `DATABASE_URL` somente no backend |

Frontend atual: https://tetetsi-frontend.vercel.app/

API atual: https://tetetsi.onrender.com

O nome do código e do repositório não determina os endereços dos deployments.
O proxy continua em `frontend/vercel.json`. Para mudar um domínio futuramente,
alinhar o destino do proxy e `FRONTEND_ORIGIN` no Render na mesma publicação.

No backend: `DATABASE_URL`, `JWT_SECRET` (32 caracteres ou mais),
`FRONTEND_ORIGIN=https://tetetsi-frontend.vercel.app` e `NODE_ENV=production`.
Nenhum segredo deve ser cadastrado no frontend ou commitado. Os arquivos
privados com credenciais dos alunos fictícios não fazem parte do repositório.

## Entrega e documentação

- [Backend e comandos](backend/README.md)
- [Frontend e integração](frontend/README.md)
- [Contrato da API](docs/api.md)
- [Banco de dados](database/README.md)
- [Grade e notas fictícias](database/demo/README.md)
- [Registro histórico da configuração anterior](docs/historico-configuracao-inicial.md)

Login, recuperação da sessão e consulta de disciplinas/notas/frequência estão
implementados. Cadastro, matrícula de escrita, requerimentos e worker/PDF não
são apresentados como funcionalidades concluídas nesta versão.

O deploy não executa SQL de modelagem, seed ou atualização de notas. No Neon
existente, preservar os dados e aplicar somente scripts incrementais revisados.
O schema antigo está arquivado em `database/legacy/schema-login.sql`.
