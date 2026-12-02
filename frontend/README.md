# Academy UFAL - login e início

Recorte do Figma: login, início, dados da conta, disciplinas e notas demonstrativas e logout. Visual inspirado no
protótipo da equipe, com menu lateral e navegação para celular. HTML, CSS e
JavaScript sem build, preservando a tecnologia e o contrato de autenticação
do pacote `tsi-integracao.zip` do Alexandre.

## O que funciona

- Login por `POST /api/login`, com matrícula/e-mail e senha.
- Exibição do nome, matrícula e curso retornados pela API.
- Logout por `POST /api/logout` e limpeza dos dados da tela.
- Alternância de visibilidade de senha, mensagens de erro e carregamento.
- Layout responsivo e navegação por teclado.
- Modo visual separado em `?demo=1`, com dados fictícios e sem chamadas ao banco.
- Página Disciplinas com busca por nome/código, filtro de situação e estado vazio.
- Página Notas com resultados fictícios, distinguindo nota não lançada de zero.

Disciplinas e Notas estão sempre identificadas como demonstrações, inclusive
quando a conta foi autenticada de verdade. Não fazem consultas ao Neon nem
representam os registros desse aluno. O banco e a API não foram alterados.

Nenhuma senha de demonstração, string de conexão, token ou hash está incluída.
O JWT recebido não é salvo no navegador. A API continua responsável pelo cookie
HttpOnly. Atualizar a página volta ao formulário: `/api/me` ainda não existe na
API revisada e não foi implementado neste recorte.

No login real, os dados da conta vêm da API. Disciplinas não são inventadas: a
tela informa que a integração acadêmica está pendente. Os quatro cards inspirados
no Figma aparecem apenas no modo demonstrativo claramente identificado.

## Visualizar localmente

Na pasta deste arquivo, execute:

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Abra `http://127.0.0.1:4173/?demo=1` para visualizar o portal, ou
`http://127.0.0.1:4173/` para o formulário. Encerre com Ctrl+C.
O servidor estático do Python não encaminha a API; login real requer a publicação
com o rewrite abaixo ou serviço equivalente. Não abra o HTML por `file://`.

## Publicar frontend na Vercel

1. Coloque `index.html`, `style.css`, `app.js` e `vercel.json` na raiz do projeto
   do frontend. Use um projeto próprio de frontend, separado do repositório da API.
2. Importe o repositório na Vercel como site estático (preset Other). Não há build.
   A raiz dos arquivos deve ser a Root Directory; não configure saída `dist`.
3. O `vercel.json` encaminha `/api/*` para `https://tetetsi.onrender.com/api/*`.
   Se o backend mudar, atualize esse destino. Não sobrescreva configurações de
   outro projeto sem mesclar as regras necessárias.
4. No Render, configure `FRONTEND_ORIGIN` como a origem exata desse frontend.
   Se usar o endereço existente da equipe, o valor é
   `https://projeto-tsi.vercel.app`. Faça novo deploy do backend após a mudança.
5. Teste login, logout e cookies pelo navegador no endereço publicado.

O navegador chama `/api` na própria origem, e a Vercel encaminha ao Render.
Essa configuração evita depender de cookies de terceiros entre os dois sites.
É necessário conferir Set-Cookie e chamadas autenticadas no deployment real.
Não cadastre DATABASE_URL ou JWT_SECRET no frontend: continuam somente na API.

## Integrar ao Express em um único serviço (alternativa)

Se a equipe decidir servir tudo pelo backend, copie os três arquivos visuais
para `public/` na API. Reaproveite o instalador de Alexandre apenas após ajustar
os arquivos de origem e conferir a cópia de destino. Não foi executado nenhum
instalador no projeto original. `vercel.json` não é necessário nesse arranjo.

## Escopo e limites

- Cadastro, recuperação de senha, disciplinas/notas reais, matrícula, boletim,
  atividades, materiais e requerimentos não foram incluídos.
- Nenhum schema ou seed é executado; nenhum arquivo da API foi substituído.
- A fonte DM Sans é carregada do Google Fonts; há fallback para fontes locais.
- O modo demonstrativo não prova login nem integração com o banco.
- Os testes locais com API simulada são separados de testes reais no Render.
- Por padrão não há opção de persistência de sessão, pois a restauração do
  perfil ainda não está implementada no backend disponibilizado.

## Conferência de publicação

1. Login com credenciais fictícias válidas da equipe: exibir dados da API.
2. Senha errada: mensagem de erro sem liberar a página inicial.
3. Logout: limpar o cookie no servidor e voltar ao formulário.
4. Atualizar a página: voltar ao formulário, comportamento atual documentado.
5. Celular: nenhum conteúdo cortado, botões e perfil acessíveis.

Esta entrega é local. Não foi publicada automaticamente na Vercel ou no Render.
