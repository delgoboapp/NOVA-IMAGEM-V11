# AGROVELYX 2.5.1 — Importação dos relatórios reais do S2

## O que mudou
- **Importar do S2** agora aceita o **.xls do jeito que o S2 Multiplicadora exporta** (não precisa mais abrir no Excel e salvar como .xlsx).
- Reconhece automaticamente os dois relatórios:
  - **Venda de Ingrediente**: data, ingrediente, quantidade, valor unitário e total, comprador, nota e observação. A granja vem do comprador ("... GRANJA SÃO JOÃO") ou da sigla no fim da observação ("CRECHE - LG" = Lago Azul, "- SJ" = São João). Vendas sem essa indicação (ex.: resíduo de fábrica / quirerão de milho) aparecem como **Sem granja** para você escolher.
  - **Utilização de Ingrediente**: ingrediente, ração e quantidade. A granja vem da sigla no fim do nome da ração (**LG** = Lago Azul, **SJ** = São João). O S2 não traz data por linha, então todas entram com a **data final do período** do relatório (ex.: 30/11/2026), caindo no mês certo do fechamento. A ração vai em "Destino interno" e o custo do S2 fica guardado no lançamento.
- Se o arquivo for aberto no subitem errado (venda dentro de Utilização, ou o contrário), o sistema avisa em qual subitem importar.
- Importar o mesmo arquivo de novo não duplica: as linhas já importadas aparecem como "Já importada".
- Depois de importar, o filtro vai sozinho para o mês do relatório.

## Conferência com os arquivos de novembro/2026
| Relatório | Linhas | Lago Azul | São João | Sem granja |
|---|---|---|---|---|
| Utilização | 237 | 190 · 493.000 kg | 47 · 28.000 kg | 0 |
| Venda | 15 | 12 · 3.945 kg · R$ 40.864,15 | 1 · 100 kg · R$ 1.181,00 | 2 (milho) · R$ 7.950,00 |

Totais iguais aos do S2: 521.000 kg na utilização e R$ 49.995,15 na venda.

## Como publicar
1. Substitua no GitHub os arquivos `public/v25.js`, `public/index.html` e `public/sw.js`. **Mantenha o seu `wrangler.jsonc`.** A pasta `src/` não mudou.
2. **Não precisa rodar nada no D1.**
3. Quando o deployment ficar `Ready`, pressione Ctrl+F5.

## Como importar
1. Tarefas Lago Azul › **Utilização de ingredientes** › Importar do S2 › escolha `UTILIZAÇÃO DE INGREDIENTE NOVEMBRO-2026.xls` › confira a prévia › Importar.
2. Tarefas Lago Azul › **Venda de ingredientes** › Importar do S2 › escolha `VENDA DE INGREDIENTE - NOVEMBRO-2026.xls` › defina a granja das 2 vendas de milho › Importar.
