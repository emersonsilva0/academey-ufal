# Banco de dados - Academey UFAL

Entrega de Emerson para Salviano. PostgreSQL no Neon, projeto informado `TSI`,
banco `neondb`, branch informada `production`. Identifique o destino no painel
antes de executar qualquer comando. Este pacote não contém credenciais.

## Usar o banco existente

O esquema e a carga acadêmica já foram aplicados por Emerson. Não é necessário
reaplicar `schema.sql`, bootstrap ou seed para conectar a API.

Configure `DATABASE_URL` no `.env` local do backend ou nas variáveis de ambiente
do serviço da API no Render. Compartilhe acesso separadamente, por canal privado.
Nunca coloque a conexão no frontend, no Git, em capturas ou no registro de IA.
Se uma credencial antiga tiver sido compartilhada em anexos ou Git, substitua-a.

Os scripts SQL podem ser usados pelo SQL Editor do Neon. A alternativa via `psql`
abaixo exige o cliente PostgreSQL instalado e uma variável de ambiente já definida.
O `psql` não carrega `.env` automaticamente.

## Arquivos

| Arquivo | Uso |
|---|---|
| `schema.sql` | Estrutura consolidada das 12 tabelas para banco vazio |
| `bootstrap_demonstracao.sql` | Curso e usuário principal em banco de demonstração novo |
| `seed.sql` | Histórico, catálogo e cenários acadêmicos de teste |
| `verificacoes.sql` | Consultas de leitura para conferir estado e vagas |

`CREATE TABLE IF NOT EXISTS` não atualiza nem valida tabelas antigas. O esquema
consolidado não é uma migração de versões anteriores. Preserve o histórico das
alterações já aplicadas no registro acadêmico.

## Reproduzir em um banco vazio separado

Use exclusivamente dados fictícios. Instale Node.js e a dependência `bcrypt`
em um ambiente local (por exemplo, a pasta `academey-api`, com `npm install`).

1. Aplique `schema.sql` no banco novo.
2. Gere e verifique localmente um hash para o usuário principal. Substitua
   somente a atribuição de `v_hash_demo` em uma cópia privada do bootstrap;
   mantenha o marcador usado no `IF`, que verifica preenchimento.
3. Execute essa cópia de `bootstrap_demonstracao.sql`.
4. Gere e verifique outro hash para o usuário auxiliar. Substitua somente a
   atribuição de `v_hash_bcrypt_aux` em uma cópia privada do seed, mantendo
   intacto o marcador da condição `IF`.
5. Execute a cópia preenchida de `seed.sql`.
6. Execute `verificacoes.sql` e compare os resultados abaixo.

Para gerar um hash, execute o bloco inteiro no PowerShell, a partir da pasta
com `bcrypt` instalado. Escolha uma senha fictícia local no lugar do exemplo:

```powershell
@'
import bcrypt from "bcrypt";
const senha = "DEFINA_UMA_SENHA_FICTICIA_LOCAL";
const hash = await bcrypt.hash(senha, 10);
console.log(hash);
console.log("Comparacao:", await bcrypt.compare(senha, hash));
'@ | node --input-type=module
```

Use apenas o hash completo de 60 caracteres cuja comparação retornou `true`.
Não copie senha ou hash para o histórico de IA. Os hashes das cópias privadas
devem permanecer fora da entrega pública. Gerar hashes novos em outro ambiente
não exige alterar a senha do usuário já existente no Neon.

Opcionalmente, com `psql` e `DATABASE_URL` definidos na sessão do PowerShell,
execute da pasta `atividades feitas`, que contém `database`:

```powershell
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f ./database/schema.sql
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f ./database/bootstrap_demonstracao.sql
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f ./database/seed.sql
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f ./database/verificacoes.sql
```

Nos comandos de bootstrap e seed, use os caminhos das cópias preenchidas se
estiverem em outra pasta. Nunca publique versões com os marcadores preenchidos.
Se houver erro, pare e examine a mensagem; não prossiga com os outros scripts.

## Estado observado e resultados esperados

As evidências fornecidas por Emerson nesta conversa confirmaram as quantidades
abaixo após a carga. Este pacote foi organizado em 28/11/2026; não houve nova
consulta ao Neon durante a organização. Mudanças posteriores da API podem
alterar essas contagens e devem ser registradas.

| Tabela | Quantidade após a carga |
|---|---:|
| usuarios | 2 |
| cursos | 1 |
| periodos_letivos | 3 |
| disciplinas | 4 |
| disciplina_pre_requisitos | 2 |
| turmas | 6 |
| matriculas | 2 |
| aluno_resumos | 1 |

Nas seis turmas conferidas, `vagas_ocupadas` correspondia à quantidade de
matrículas com status `ativa`. A turma histórica tem uma matrícula `aprovada`
e contador zero; a turma E tem uma matrícula ativa, capacidade 1 e contador 1.
O resumo `cr = 8.50` e `creditos_concluidos = 4` foi inserido como dado fictício;
ele não comprova cálculo pelo worker. As contagens não comprovam auditoria de
todos os campos nem cobertura de todas as regras.

O índice `usuarios_matricula_lower_uq` e o `DEFAULT` de protocolo foram
conferidos por metadados. Na última evidência da sequência, `last_value = 1`
e `is_called = false`; a geração por inserção continua pendente de teste.

## Convenções e validade dos dados

- Curso de demonstração: Ciência da Computação; matrícula principal `20260001`.
- Matrícula auxiliar `20269999`: criada somente para ocupar a turma E.
- Códigos de disciplina `TSI001` a `TSI004`: catálogo fictício para testes.
- `2025.2`: histórico fechado; `2026.1`: cenário ativo; `2026.2`: cenário futuro.
  São rótulos fictícios, não o calendário acadêmico oficial.
- Na primeira execução, o seed abre a janela de `2026.1` de um dia antes até
  dez dias depois da execução. `ON CONFLICT DO NOTHING` não renova essa janela.
  Confira as datas reais com `verificacoes.sql` antes de demonstrar matrícula.
- Para os testes propostos, `24M12` e `35M34` representam intervalos distintos;
  `24M12` coincide entre as turmas A e B. A API deve documentar e interpretar
  os códigos completos para detectar sobreposições, não só comparar textos.
- Os dados do Figma diferem desse cenário. Nenhuma extensão do banco para
  atividades, anexos, AB1/AB2 ou materiais foi incluída neste pacote.

O seed preserva valores existentes por `ON CONFLICT DO NOTHING`, mas não é
script de reset. Reexecução depois de mudanças da API não foi testada. Algumas
checagens verificam existência/vínculo sem comprovar compatibilidade completa
de todos os registros reutilizados. Use o bootstrap e o seed em banco novo;
não reaplique no TSI atual para tentar restaurar o cenário inicial.

## Contrato de dados para Salviano

- Matrícula: `ativa`, `cancelada`, `aprovada`, `reprovada`.
- Requerimento: `em_analise`, `deferido`, `indeferido`.
- Só matrículas `ativa` entram em `vagas_ocupadas` neste cenário. Cancelamento
  libera vaga; conclusão deve ajustar o contador na mesma transação.
- Abertura de requerimento: omita `protocolo` no INSERT para utilizar o DEFAULT.
  Trata-se de expressão padrão, não de trigger. Sequências podem ter lacunas.
- Consulte IDs por chaves de negócio; não fixe os IDs observados no Neon.

Matrícula deve ocorrer em uma transação com a mesma conexão: bloquear a linha
do usuário com `FOR UPDATE`, conferir duplicidade/rematrícula, janela,
pré-requisitos e horários, reservar vaga por UPDATE condicional, gravar a
matrícula e confirmar. Use ROLLBACK diante de falha. Todos os fluxos que alteram
matrículas do aluno precisam respeitar a ordem de bloqueios. Cancelamento não
deve decrementar vagas duas vezes; rematrícula exige revalidação e nova reserva.
Essas regras e os testes concorrentes são responsabilidade da API, não estão
automaticamente implementados pelo DDL.

## Roteiro de integração a implementar e testar

Os caminhos HTTP precisam ser confirmados no contrato da API. O roteiro abaixo
identifica turmas por código, disciplina e período e parte do estado inicial:

| Ordem | Ação | Resultado esperado |
|---|---|---|
| 1 | Matricular principal em TSI002 / A / 2026.1 | Sucesso; cria ativa e ocupa uma vaga |
| 2 | Repetir matrícula na mesma turma | Rejeição sem consumir outra vaga |
| 3 | Tentar TSI003 / B / 2026.1 | Rejeição por conflito com A: 24M12 |
| 4 | Tentar TSI004 / D / 2026.1 | Rejeição: TSI002 não está aprovada |
| 5 | Tentar TSI003 / E / 2026.1 | Rejeição: turma lotada; horário distinto de A |
| 6 | Tentar TSI002 / F / 2026.2 | Rejeição: período/janela fechados |

Cada rejeição deve preservar matrículas e contadores. Defina os códigos HTTP
no contrato compartilhado com o frontend. Testes 2 e 3 dependem do sucesso do 1.

## Limites e responsabilidades

A entrega de Emerson cobre a estrutura e os dados de demonstração no Neon.
API/publicação na Vercel, frontend e execução/hospedagem de worker ficam com
os respectivos responsáveis da equipe. As tabelas `outbox_jobs` e `boletins_pdf`
não comprovam que exista um worker em funcionamento. A decisão final entre
processamento pelo PostgreSQL e Redis deve ser alinhada com o ADR em rascunho.

Continuam pendentes: autenticação HTTP com Neon, regras de matrícula por HTTP,
testes concorrentes/rollback, geração real de protocolo e consumo dos jobs,
recálculo do CR, PDF e integração com frontend. A fórmula do CR exige decisão
documentada; o único valor 8.50 do seed não define a fórmula geral.

## Origem e alterações na preparação

Fonte principal: conversa Gemini exportada no PDF `Configuração do Notebook TSI`,
46 páginas. O esquema final aparece nas páginas 40-44 e o bootstrap/guia nas
páginas 44-46. O seed corresponde à última revisão com marcador, aplicada e
conferida pelo aluno. Cópias textuais dessa revisão foram usadas para preservar
a sintaxe SQL sem os espaços e quebras introduzidos pela extração do PDF.

Nesta preparação foram salvos os arquivos, corrigido o e-mail do bootstrap para
`example.invalid`, mantido `protocolo VARCHAR(32)` e incluídas consultas de leitura
e instruções PowerShell. Os arquivos anteriores da API foram preservados.
Nenhum SQL foi executado no Neon durante a montagem desta entrega.
