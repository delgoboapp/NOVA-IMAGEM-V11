# AGROVELYX 2.7 · App no celular (PWA) + Modo offline

## O que muda
1. **Ícone próprio no iPhone e no Android.** Ao "Adicionar à Tela de Início", aparece o porquinho do AgroVelyx (não mais a letra A). O app abre em tela cheia, sem a barra do Safari, com o nome "AgroVelyx".
2. **Modo offline de verdade.**
   - Sem internet, o sistema inteiro fica **LARANJA** e aparece uma faixa no topo: "MODO OFFLINE · X aguardando envio".
   - Nenhum erro de "não foi possível salvar na nuvem". O lançamento é salvo no aparelho e a mensagem diz: "Salvo neste aparelho. Será enviado quando a internet voltar."
   - Quando a internet volta, os lançamentos são enviados sozinhos, na ordem em que foram feitos. O tema volta ao **VERDE** e a faixa mostra "✓ Online · X lançamentos enviados".
   - **Lançamento novo só soma. Edição sobrepõe apenas aquele registro, pela ID.** Nada é apagado nem duplicado. Se a conexão cair no meio do envio, reenviar não duplica.
   - Dá para fechar e abrir o app sem internet: ele abre com os dados da última vez que esteve online.
   - Se o servidor recusar algum lançamento feito offline (exemplo: o animal foi inativado por outra pessoa enquanto você estava sem sinal), ele aparece em "Ver recusados" na faixa do topo, com o motivo.
   - Os dados guardados no aparelho ficam **criptografados** (AES-GCM, chave que não sai do navegador).
   - O botão "Sair" não deixa sair se houver lançamentos não enviados, para não perder dados.

## O que funciona sem internet
- Todos os cadastros e lançamentos pelos formulários (Novo lançamento / Editar), incluindo os do RH.
- Lançamentos de manejo por animais em lote (cio, cobertura, parto, desmame, vacinação etc.).
- Mudança de fase/lote/instalação do animal.
- Consultas de tudo o que já estava carregado.

## O que continua precisando de internet (aparece um aviso claro, sem erro)
- Importação de planilhas do S4 e de NF-e (XML); ordens de produção e confirmação de produção; compras e saídas de estoque da fábrica.
- Envio e abertura de PDFs/arquivos (R2), backup total, usuários e permissões, troca de senha, primeiro login no aparelho.

## Arquivos alterados
- `public/offline.js` (NOVO): modo offline, fila, sincronização e faixa de conexão.
- `public/manifest.webmanifest` (NOVO) e pasta `public/icons/` (NOVA): ícones do app.
- `public/sw.js`: guarda as telas para abrir sem internet (inclui o /rh).
- `public/index.html` e `public/rh/index.html`: ícone, manifesto e carregamento do offline.js (versão ?v=270).
- `public/styles.css`: tema laranja do modo offline e faixa do topo (no fim do arquivo).
- `public/app.js`: mensagens ajustadas; o botão "SALVAR DADOS OFFLINE" saiu (o salvar normal já funciona offline); "Sair" protege lançamentos pendentes.
- `src/v231.js`: lançamentos em lote e movimentações enviados depois de offline não duplicam se forem reenviados.
- Não há migração de banco (D1). Nada no wrangler.jsonc muda.

## Como publicar
1. Substitua no GitHub (AGROVELYX) os arquivos acima (ou suba a pasta inteira deste pacote) e dê commit.
2. Aguarde o deploy do Worker terminar (a mudança em `src/v231.js` precisa ir para o servidor).
3. Abra o sistema no computador e dê **Ctrl+Shift+R** uma vez.

## No iPhone (importante)
1. Se já existe um atalho antigo na tela inicial (o da letra A), **apague**. O iPhone guarda o ícone antigo.
2. Abra **agrovelyx.delgobo-ericluiz.workers.dev** no **Safari**, toque em **Compartilhar → Adicionar à Tela de Início**.
3. Abra pelo ícone novo e **faça login dentro do app** (o app da tela inicial não usa o login do Safari).
4. Com internet, navegue uma vez pelas telas principais. Depois disso ele funciona offline.

## Como testar o offline
1. Com o app aberto e logado, ligue o **modo avião**. O tema fica laranja.
2. Faça um lançamento de teste. Aparece "1 aguardando envio".
3. Feche o app, abra de novo (ainda no modo avião): o lançamento continua lá.
4. Desligue o modo avião. Em até 15 segundos (ou tocando em "Verificar conexão") o tema volta ao verde e aparece "1 lançamento enviado".
5. Confira o registro no computador.

---

# Também no 2.7 · Importador de colaboradores (RH → Colaboradores → Importar colaboradores)
Agora aceita a relação de colaboradores do jeito que sai da folha:
- **Matrícula** (colunas "Cadastro", "Matrícula", "Chapa" ou "Registro").
- **Situação**: "Trabalhando" e "Férias" viram **Ativo**; "Demitido/Desligado" vira **Desligado**; o resto (Auxílio Doença, Aposentadoria, Licença…) vira **Afastado**, guardando o texto original em "Situação na folha".
- Coluna única **"FUNÇÃO - SETOR"** é separada em Cargo e Setor. O setor é padronizado (CRECHE → Creche, GESTACAO → Gestação, FABRICA DE RAÇÃO/RACAO → Fábrica de ração…), usando a grafia que já existir no sistema.
- Quem já existe é encontrado pela **matrícula** e, se não tiver, pelo nome. Reimportar a mesma planilha não duplica nada.
- Se a matrícula da planilha já pertencer a **outra pessoa** no sistema, a linha aparece como **Conflito** e não é importada.
- Só a **primeira aba** do Excel é lida. Importe cada granja logado nela.
- Arquivo alterado: `public/v26.js`.
