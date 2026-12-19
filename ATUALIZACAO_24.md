# AGROVELYX 2.4 — Importação do S4, inconsistências, mapa de produção e entrada de NF-e (XML)

## Como publicar (nesta ordem)

1. **Backup**: exporte o D1 `agrovelyx-prod` e guarde uma cópia do código atual do GitHub.
2. **Migração 017** (só é necessária para a NF-e e o estoque de insumos; a importação do S4 funciona sem ela):
   Cloudflare → D1 → `agrovelyx-prod` → Console. Execute **`017_01.sql` até `017_08.sql`, em ordem, um por vez**, que estão em `migrations/017_console_bloco_a_bloco/`.
   É uma migração só de `CREATE ... IF NOT EXISTS`: não apaga nem altera nada, e rodar de novo não causa problema.
   A migração 016 precisa já estar aplicada (ela já está, se a fábrica de ração funciona).
   Para conferir: `SELECT name FROM sqlite_master WHERE name LIKE 'agv24_%';` deve listar 6 tabelas.
3. **GitHub**: envie as pastas `public/` e `src/` para a raiz do repositório. **Mantenha o seu `wrangler.jsonc`**.
4. Quando o deployment ficar `Ready`, pressione Ctrl+F5. O rodapé deve mostrar **Versão 2.4**.

## O que há de novo

### Importar do S4 (Administração → Importar do S4)
- Arraste as planilhas `.xlsx` exportadas do S4. O sistema reconhece sozinho:
  Lista de inspeções · Inconsistência de plantel · Inconsistência da creche · Inconsistência da terminação · Mapa de produção.
- Se o mesmo relatório for enviado mais de uma vez, o arquivo repetido é ignorado (a comparação é feita pelo conteúdo).
- **Reimportar não duplica**: animais são identificados pela ID primária do S4, lotes pelo código e semanas pelo ano e semana. Na reimportação, o que mudou é atualizado.
- Fase, lote, localização, situação, sexo, nascimento e brinco já definidos no AGROVELYX **não são sobrescritos** pelo S4.
- A data de exportação vem do nome do arquivo e pode ser corrigida na prévia. Ela serve para calcular datas reais, por exemplo: "vazia há 12 dias" vira "vazia desde 30/11".

### Inconsistências (Gestão → Inconsistências)
- Calculadas pelo próprio AGROVELYX a partir dos manejos lançados (cobertura, desmame, parto, gestação):
  leitoa sem cobertura acima de X dias de idade, matriz vazia há mais de X dias, animal descartado sem saída, lote de creche ou terminação alojado há tempo demais, lote aberto sem animais e lote sem localização.
- Os limites podem ser editados na aba **Parâmetros**. Os padrões são 240, 7, 30, 45 e 110 dias.
- Cada aba mostra a comparação com o último relatório do S4: quantos apontamentos estão em comum e quantos aparecem só no S4.
- Ações direto da lista: **Lançar cobertura**, **Dar saída** (descarte, venda ou morte), **Encerrar lote** e **Editar**.

### Inspeção de leitoas (Operacional)
- Mostra peso médio, aprovação, GPD e idade, com resumo por data e o histórico de cada leitoa no PIA.
- Uma nova inspeção é lançada em lote, no mesmo fluxo de seleção de animais dos outros manejos.

### Mapa de produção (Gestão)
- Mostra as entregas semanais contra a meta, o acumulado, o saldo, o % atingido e o peso médio, com gráfico.
- A tabela semana a semana traz entregas, reprodução, maternidade e perdas. As linhas **AGV** mostram o que foi lançado no AGROVELYX, para conferir com o S4.

### Entrada de NF-e (XML) — Estoque e Patrimônio, também no menu da Fábrica de Ração
- Lê emitente, itens, NCM, lote e validade direto do XML e classifica cada item, mandando para o estoque certo:
  - Ingredientes de ração → **estoque da Fábrica de Ração**, o mesmo que as ordens de produção baixam. O fornecedor e o ingrediente também são cadastrados automaticamente.
  - Medicamentos, vacinas e material veterinário → **Farmácia**
  - Sêmen e material de inseminação → **Reprodução**
  - Limpeza e desinfecção, EPI, peças, combustível e outros → **Almoxarifado**
  - Ração pronta → **Ração pronta**; frete e serviços → **não estocar**
- Na prévia dá para trocar a categoria, o nome no estoque e a conversão de unidade (SC de 50 kg vira 50 kg). A conversão é detectada sozinha quando a descrição traz o peso.
- O sistema **aprende**: a escolha fica gravada por fornecedor e código do produto, e a próxima nota do mesmo produto já vem direcionada.
- **A mesma nota nunca entra duas vezes**, porque a chave de 44 dígitos é verificada. Se a internet cair no meio da importação, basta importar o mesmo XML de novo: o sistema continua de onde parou.
- O fornecedor também é cadastrado em Comercial → Fornecedores, com o CNPJ.

### Estoque de insumos (e atalho Sanidade → Farmácia)
- Mostra saldo por item, lotes, validade, custo e valor em estoque, com filtro por área.
- Alertas de **vencidos**, **vencendo em 30 dias** e **abaixo do mínimo**. O estoque mínimo é definido por item.
- A **saída** registra motivo e destino (lote, galpão ou setor) e baixa primeiro o lote que vence antes. O saldo não fica negativo.

### Melhorias gerais
- O painel inicial ganhou cartões de plantel, inconsistências, entregas contra a meta e alertas de estoque.
- O PIA agora mostra a situação reprodutiva (ciclo, idade, última cobertura, parto, desmame, dias vazia), os alertas e as inspeções do animal.
- Os registros agora são carregados em páginas, então o sistema não para mais em 5.000 registros. A permissão de leitura é consultada uma vez por módulo e não uma vez por registro, o que deixa a abertura bem mais rápida para usuários que não são administradores.

## Observações importantes
- As **391 leitoas** que vieram só da lista de inspeções não têm situação reprodutiva atual (o S4 não informa isso nesse relatório). Elas **não geram alerta** até o primeiro manejo lançado no AGROVELYX, ou até aparecerem num relatório de plantel do S4. Exportar a lista completa do plantel do S4 resolve isso.
- O "Mapa de produção" do S4 vira os números oficiais da semana. As entregas calculadas pelo próprio AGROVELYX dependem de lançar as vendas e cargas.
- Vacinação e tratamento ainda **não baixam o estoque da farmácia automaticamente**. Por enquanto, use **Saída** no estoque.
- Os testes foram feitos localmente (Wrangler + D1 local) com as planilhas reais do S4 e com NF-e de exemplo. Antes de colocar dados reais, faça o teste no DEMONSTRATIVO e uma importação de NF-e real.

## Arquivos alterados
- `src/index.js` (rotas v24, paginação e permissões em cache), `src/v231.js` (Inspeção de leitoas no lançamento em lote), **novo** `src/v24.js`
- `public/app.js` (carregamento paginado), `public/index.html`, `public/sw.js`, `public/styles.css`, **novo** `public/v24.js`
- **novo** `migrations/017_agrovelyx_24_estoque_nfe.sql` e `migrations/017_console_bloco_a_bloco/`
