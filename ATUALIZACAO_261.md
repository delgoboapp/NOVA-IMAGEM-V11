# AGROVELYX 2.6.1 — RH: organograma, documentos e backups

Este pacote vai **por cima da 2.6 RH, que já está publicada**.

## Novidades
**No /RH**
- **Organograma** no menu lateral, com dois subitens:
  - **Organograma resumido**: só as funções e a posição de cada uma. Tem o botão "+ Novo cargo". Clicando no quadro dá para renomear o cargo (os colaboradores daquele cargo são atualizados juntos), mudar o setor, escolher a quem ele é subordinado ou ocultá-lo.
  - **Organograma detalhado**: nome, cargo, setor e matrícula de cada colaborador. Clicando no quadro dá para trocar cargo, setor e **chefia direta**.
  - Nos dois, os quadros se arrastam com o mouse ou com o dedo, e a posição fica salva sozinha. Também têm os botões "Organizar automaticamente" e "Imprimir / PDF".
- **Colaboradores › Ver documentos**:
  - Reúne num lugar só o contrato e os outros documentos enviados, os anexos de ASO, atestados, ocorrências, férias e CAT, e os certificados de treinamento.
  - Filtro por tipo, período e texto.
  - Botões **Abrir** e **Baixar** em cada arquivo, **ZIP** com tudo o que está filtrado ou só com os marcados, e **+ Enviar documento**.
- **Backups**, item antes de "Voltar ao AgroVelyx":
  - **Backup total do RH**, que gera o arquivo `BACKUPRH_<GRANJA>_<DD-MM-AAAA>_<HHhMM>.json`.
  - **Backup completo com anexos (ZIP)**.
  - **Carregar backup de RH**: confere se o arquivo está íntegro, mostra o que muda, baixa um backup de segurança antes e restaura.
  - **Automático**: ao clicar em RH dentro do AgroVelyx, o backup do RH é baixado **antes** de abrir o /RH. Abrindo o /rh direto, ele também baixa.
- **Calendário**: os dias de feriado agora aparecem em cor forte (vermelho = nacional, azul = estadual, verde = municipal, amarelo = ponto facultativo). Se você cadastrar uma data que já existe, o sistema avisa e mostra onde ela está.
- Em **Configurações do RH**, o mínimo por setor agora mostra também os setores padrão, mesmo antes de ter colaboradores neles.

**No AgroVelyx (Administração)**
- **Documentos e conformidade**:
  - Botão **Importar documento** (PDF ou foto, guardado no R2), com tipo, setor, lote, data e validade. O sistema avisa quando um documento está vencido ou vence em 30 dias.
  - Em cada documento: **Ver**, **Compartilhar** e **Excluir**.
  - Compartilhar: no celular, abre o compartilhamento do aparelho já com o arquivo. No computador, baixa o arquivo e abre o WhatsApp.
  - Excluir: pede o motivo e manda o documento para a aba "Excluídos", de onde dá para restaurar.
- **Backup**, novo item:
  - **Salvar backup total do sistema**, que gera o arquivo `BACKUPTOTAL_<GRANJA>_<DD-MM-AAAA>_<HHhMM>.json`. Para o usuário Master/Admin, ele leva todas as tabelas da granja, exceto login e senhas.
  - **Restaurar sistema**: confere se o arquivo está íntegro, mostra o que muda, baixa um backup de segurança antes e restaura os cadastros.
  - **Automático ao entrar no sistema**, no máximo uma vez a cada 30 minutos por aba, para não baixar um arquivo a cada F5.

## Como publicar
1. Envie para o GitHub **mantendo o seu `wrangler.jsonc`**:
   - `public/`: `index.html`, `sw.js`, `styles.css`, `rh.js` e `rh/index.html`. O `app.js` e o `v26.js` vão iguais, só por garantia.
   - `src/`: `index.js` e `rh.js`.
2. **D1: não precisa rodar nada.**
3. Quando o deploy ficar `Ready`, pressione **Ctrl+F5** no AgroVelyx e no /rh.

## O que vale saber
- **Restaurar** devolve os cadastros (`erp_records`). As tabelas internas de compras, ordens e estoque vão no arquivo só como cópia. Para voltar o banco inteiro existe o **Time Travel do D1**: Cloudflare › D1 › agrovelyx-prod › Time Travel volta o banco a qualquer minuto dos últimos dias.
- **Restaurar não apaga** registros criados depois do backup. Eles aparecem na prévia.
- **Excluir documento** tira o documento da lista e guarda o motivo, mas o arquivo continua no R2.
- **Usuário que não é administrador** faz um backup parcial, só dos cadastros que ele enxerga. O sistema avisa isso na tela.
- **Downloads automáticos**: na primeira vez, o navegador pode perguntar se permite baixar arquivos do site. Clique em **Permitir**.
