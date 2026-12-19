# AGROVELYX 2.5.2 — Farmácia pelo S4 e menu da Fábrica

## 1. Farmácia (estoque) — Sanidade e Biossegurança
- **Importar do S4 (CSV/Excel)**: lê a "Lista de itens de sanidade em estoque" exportada do S4, em `.xlsx` ou `.csv`. Antes de gravar, mostra uma prévia com os itens novos, os atualizados (saldo antes e agora), os sem alteração e os que saíram da lista.
  - O S4 só lista o que tem saldo. Item que estava no sistema e não veio na lista nova passa a **Zerado**.
  - Importar o mesmo arquivo de novo não altera nada.
- **Estoque mínimo por item**: todo item novo entra com **15 unidades**. Saldo **até o mínimo** = **Estoque crítico**. Altere direto na coluna "Mínimo" (salva sozinho) ou use **Definir mínimo dos filtrados** para aplicar o mesmo valor a vários itens. Mínimo 0 = o item nunca fica crítico. O mínimo definido é mantido nas próximas importações.
- **Filtros**: situação (Todos, Estoque crítico, Zerado, Normal), grupo, busca por nome e ordenação (nome, críticos primeiro, menor estoque, maior valor). Os cartões "Estoque crítico" e "Zerados" também filtram ao clicar.
- **Baixar Excel, PDF e CSV** com o que estiver filtrado. Itens críticos e zerados saem destacados.
- **Não precisa rodar nada no D1.** Os itens ficam em `erp_records` (tipo "Farmácia (estoque)"). O aviso da migração 017 sai dessa tela; a migração continua necessária para a **Entrada de NF-e (XML)** e o **Estoque de insumos**.

Conferência com o arquivo de 16/12/2026: 97 itens, R$ 285.683,59 (igual ao S4, tanto pelo CSV quanto pelo Excel); 39 itens com saldo até 15 unidades.

## 2. Fábrica de Ração › Movimentações da Fábrica
- O grupo **Tarefas Lago Azul** saiu do menu. **Venda de ingredientes** e **Utilização de ingredientes** agora ficam em **Fábrica de Ração**, dentro do submenu expansível **Movimentações da Fábrica**.
- Os lançamentos já feitos não mudam.

## Como publicar
1. Substitua no GitHub a pasta `public/` (arquivos alterados: `index.html`, `sw.js`, `styles.css`, `v25.js` e o novo `v252.js`). **Mantenha o seu `wrangler.jsonc`.** A pasta `src/` não mudou.
2. Quando o deployment ficar `Ready`, pressione Ctrl+F5.
