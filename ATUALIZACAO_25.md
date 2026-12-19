# AGROVELYX 2.5 — Tarefas Lago Azul

## Como publicar
1. Envie a pasta `public/` deste ZIP para a raiz do repositório no GitHub (substituindo os arquivos). **Mantenha o seu `wrangler.jsonc`**. A pasta `src/` não mudou.
2. **Não precisa rodar nada no D1.** Os lançamentos ficam em `erp_records` (tipos "Venda de ingredientes" e "Utilização de ingredientes").
3. Quando o deployment ficar `Ready`, pressione Ctrl+F5.

## Menu
**Tarefas Lago Azul** fica entre *Cadastros* e *Administração* e tem dois subitens:
- **Venda de ingredientes**: quantidade (kg), valor por kg e valor total (R$)
- **Utilização de ingredientes**: quantidade (kg). Lançamentos feitos na primeira versão ("Utilização de ração") aparecem aqui.

## Em cada subitem
- **Lançar** manualmente (granja, data, ingrediente, kg, destino, documento, responsável).
- **Importar do S2 (Excel/CSV)**: lê .xlsx ou .csv (com separador ; , ou tab) e separa as linhas entre Lago Azul e São João automaticamente, pela coluna de granja ou pelo título da seção ("Granja: LAGO AZUL"). Antes de gravar, mostra uma prévia com as colunas reconhecidas, que podem ser ajustadas. Linhas sem granja podem ser atribuídas na mão, e uma linha que já foi importada não entra de novo. Arquivo .xls antigo: salve como .xlsx ou .csv.
- **Filtros**: granja, mês de fechamento, período (de/até), busca.
- **Baixar Excel, PDF e CSV** com o que estiver filtrado.
- **Editar / Cancelar** (com motivo; nada é apagado).

## Fechamento mensal (Agroceres)
Clique em "Mês anterior (fechamento)", deixe "Todas as granjas" e baixe o arquivo.

## Pendente
Resolvido na 2.5.1: o leitor foi ajustado aos relatórios reais do S2 (ver ATUALIZACAO_251.md).
