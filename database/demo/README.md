# Dados fictícios adicionais

Arquivos incrementais preparados e testados localmente para o banco existente:

1. `catalogo.json`: transcrição das duas listas da imagem, com 14 disciplinas.
2. `seed-grade.sql`: seis disciplinas para 20260001 e seis para Bruno Oliveira,
   matrícula 20260002. Seleciona as seis primeiras de cada lista, sem ACE4 e ACE6.
3. `notas-demonstracao.sql`: quatro aprovadas e duas reprovadas por aluno (66,7%
   das seis novas disciplinas); executar somente depois da carga da grade.
4. `verificacoes-grade.sql`: consultas de leitura, sem hashes ou senhas.

`seed-grade.sql` contém o marcador `__HASH_BCRYPT_BRUNO__`; ele deve ser
substituído localmente por um bcrypt real de 60 caracteres da senha escolhida
para a conta fictícia. O marcador bloqueia a execução acidental. Não publicar
senhas, hashes reais ou arquivos locais de acesso no repositório.

As cópias privadas já fornecidas a Emerson não são incluídas aqui. Estes arquivos
não são executados por `npm start`, pelo build ou pelo deploy. Não reaplicar o
schema ou o seed antigo para reiniciar o banco.

Preservação: reutiliza curso e período ativo existentes; preserva histórico e
usuário auxiliar; reutiliza Banco de Dados pelo nome sem duplicação. Professores
e horários são fictícios, registrados nas turmas. Não cria login de professor.
CH total = horas semanais x 15; créditos = horas semanais, convenção fictícia.

As novas matrículas começam ativas e sem resultados. O SQL de notas encerra essas
matrículas como aprovadas/reprovadas e ajusta os contadores de vagas. O resumo
fictício usa média ponderada pela carga de todas as tentativas encerradas com
nota, inclusive reprovações, e créditos únicos de disciplinas aprovadas. Essa
convenção de demonstração não representa regras oficiais validadas da UFAL.

Reexecuções preservam mudanças posteriores; conflitos abortam a transação.
O usuário deve conferir o resultado real no Neon e no frontend após a aplicação.
