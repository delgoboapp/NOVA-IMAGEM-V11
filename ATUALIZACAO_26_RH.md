# AGROVELYX 2.6 — AgroVelyx /RH (futuro Stratéchne RH)

Pacote único. Ele substitui o pacote "2.6 Escalas" que foi entregue antes e não chegou a ser publicado.

## O que entra
O RH passa a abrir em **/rh** (exemplo: `agrovelyx.delgobo-ericluiz.workers.dev/rh/`), com menu próprio e o **mesmo login**. No AgroVelyx, o grupo RH do menu vira o atalho **"Abrir AgroVelyx /RH"**.

Menu do /RH:
- **Painel do RH**: colaboradores ativos, travas da escala da semana, quem está sem escala, ausentes hoje, ASO vencido, CAT sem recibo, certificados vencendo, ocorrências do mês, colaboradores por setor e próximos feriados.
- **Colaboradores**: cadastro completo com nome, **CPF** e **PIS** (os dois validados), nascimento, **admissão**, telefone, e-mail, endereço, cargo, setor, superior, salário-base, jornada, regime de ponto e situação.
  - **Matrícula automática**: seis dígitos, começa em **101020**, sobe de **2 em 2** e **pula todo número que tenha 13**. É uma sequência única para todas as granjas, e um número nunca é reaproveitado. O botão "Gerar matrícula" numera quem já está cadastrado, pela ordem de admissão. Uma matrícula antiga digitada à mão fica guardada como "Matrícula anterior".
  - A busca aceita nome, matrícula, CPF ou PIS. Cada colaborador tem uma **ficha** com o histórico (ASO, ocorrências, treinamentos, CAT, férias). A lista exporta em Excel e CSV, e a importação por planilha continua.
- **Cargos e setores**: organograma.
- **Escalas**: escala da semana por setor, escalas cadastradas, mensagens do WhatsApp e relatório de escalas, como já descrito antes. Agora com as **travas**:
  - mínimo de pessoas por setor em cada dia;
  - máximo de dias seguidos trabalhando (padrão 6);
  - descanso mínimo entre jornadas (padrão 11 h);
  - aviso de quem está escalado em feriado.
- **Calendário**: botões para ligar e desligar feriados **nacionais**, **estaduais**, **municipais** e **ponto facultativo**.
  - Os nacionais e os facultativos são calculados sozinhos todo ano, inclusive Carnaval, Sexta-feira Santa e Corpus Christi.
  - O estado e o município são escolhidos na lista, e a lista de municípios vem do IBGE.
  - Os municipais você cadastra uma vez e eles se repetem todo ano. **Ponta Grossa já vem carregada**: 15/09 (aniversário da cidade) e 26/07 (Sant'Ana, confirme com a prefeitura).
  - Em cada data dá para marcar **"Não trabalha"**. Nesse dia a escala põe todos de folga.
- **Relógio de ponto (EM TESTE)**: botão **"Importar arquivo de ponto"**. Ele lê o AFD (Portaria 671 e o antigo 1510) e planilhas com CPF ou PIS, data e hora.
  - Antes de gravar, aparece uma prévia com o arquivo, o formato, o período, quantas marcações vieram, quem foi identificado (por CPF, PIS ou matrícula), quem está sem cadastro e quais marcações são repetidas. As repetidas não entram de novo.
  - Cada importação fica no histórico, e as marcações aparecem por colaborador e por dia, ao lado da escala.
- **Ocorrências**: atraso, falta, atestado, advertência, suspensão, afastamento e outras, com anexos. Para editar ou cancelar é preciso dar o motivo, e fica o **histórico** de quem fez e quando. Nada é apagado.
- **Férias e ausências**: com anexos. Os lançamentos aprovados entram sozinhos na escala.
- **Treinamentos**:
  - **Editar treinamento**: instrutor, empresa do instrutor, local, horário, carga horária, validade em meses e as logomarcas do treinamento e da empresa. A logomarca da granja é fixa e vem de Configurações.
  - **Participantes**: os colaboradores, mais o botão **"+ Adicionar terceiro"** (nome, CPF, empresa e telefone).
  - **Comunicado pelo WhatsApp** para cada participante.
  - **Lista de presença** para imprimir e assinar, com as logomarcas.
  - **Finalizar**: você marca a presença, e cada presente recebe um **certificado com código de verificação**.
  - O **certificado** sai em PDF na horizontal (A4 paisagem), com as três logomarcas e o CPF mostrado pela metade. O PDF é montado na hora em que alguém abre o link, e o botão de WhatsApp manda esse link. A página de verificação abre **sem login**: `/api/public/certificado/CÓDIGO`.
  - Certificados vencidos ou vencendo em 30 dias aparecem no aviso.
- **ASO**: admissional, periódico, retorno ao trabalho, mudança de risco ocupacional e demissional.
  - Cada ASO guarda médico, CRM, clínica, resultado, próximo exame e anexo.
  - A situação de cada colaborador aparece como em dia, vence em 30 dias, vencido ou sem ASO.
  - O prazo do periódico é de **12 meses** por padrão e pode ser ajustado por cargo em Configurações, conforme o PCMSO.
- **CAT**:
  - **Abertura de CAT**: o formulário completo, com acidente, atendimento, CID, testemunhas, afastamento e anexos.
  - **Registro de CAT**: lista de todas as CATs, com número interno, prazo (1º dia útil seguinte, ou imediato em caso de óbito), recibo do eSocial e impressão.
- **Configurações do RH**: as travas da escala, o mínimo por setor, o prazo do ASO por cargo, o responsável que assina os certificados e a logomarca da granja.

## Como publicar
1. **Backup**: guarde uma cópia da versão atual do GitHub.
2. Envie para o GitHub **mantendo o seu `wrangler.jsonc`**:
   - `public/`: `index.html`, `sw.js`, `styles.css`, `app.js`, `v26.js`, `rh.js` e a pasta nova `rh/` (com `rh/index.html`).
   - `src/`: `index.js` (alterado) e `rh.js` (novo).
3. **D1: não precisa rodar nada.** Tudo fica em `erp_records`. Os tipos novos (ASO, CAT, Ocorrências, Certificados, Ponto, Configuração do RH) seguem a permissão de **Colaboradores**: quem pode mexer em Colaboradores pode mexer no RH.
4. **R2, para os anexos** (ASO, CAT, ocorrências, atestados e o arquivo original do ponto):
   1. No painel da Cloudflare, abra **R2** e ative. A Cloudflare pode pedir um cartão, mesmo no plano gratuito.
   2. **Create bucket** com o nome `agrovelyx-arquivos`. Deixe o bucket **privado**, sem acesso público.
   3. No `wrangler.jsonc`, cole o trecho do arquivo `R2_trecho_wrangler.txt`.
   4. Faça o commit e espere o deploy ficar `Ready`.
   - Enquanto o R2 não estiver ligado, o sistema funciona normalmente, mas sem guardar anexos: ele avisa ao tentar enviar um arquivo.
5. Quando o deploy ficar `Ready`, pressione **Ctrl+F5** e abra `/rh/`.

## Roteiro de teste (no DEMONSTRATIVO)
1. Abra o /RH, vá em Colaboradores e clique em **Gerar matrícula**. Confira se a numeração começa em 101020 e sobe de 2 em 2.
2. Cadastre um colaborador com CPF. Tente um CPF errado: o sistema deve recusar.
3. Em Configurações do RH, coloque o mínimo de 2 na Maternidade. Monte a "Escala do setor" e confira as travas na Escala da semana.
4. No Calendário, marque 25/12 como "Não trabalha" e confira a escala dessa semana.
5. Em Treinamentos: crie um treinamento com um terceiro, mande o comunicado para o seu próprio WhatsApp, imprima a lista, finalize e abra o PDF do certificado pelo link.
6. Lance um ASO, abra uma CAT e lance uma ocorrência com anexo (precisa do R2 ligado).

## Limites
- **Relógio de ponto em teste**: a leitura será ajustada quando o modelo do relógio da granja for confirmado. Mande um arquivo exportado dele.
- **Estaduais**: entram prontos só os de 13 estados com data conhecida, e devem ser conferidos na lei de cada estado. O do Paraná (19/12) está marcado "conferir": pode ter sido revogado pela Lei 18.384/2014. Ele pode ser ocultado no Calendário.
- **Municipais**: não existe fonte oficial gratuita para todo o Brasil, então cada município é cadastrado uma vez.
- **CAT**: o sistema não transmite ao eSocial. A CAT oficial é enviada pelo eSocial (S-2210), e o número do recibo é registrado aqui.
- **Certificado**: quem tiver o link consegue abrir, por isso o CPF aparece pela metade.
- **Horas**: as horas do relatório são previstas pela escala. A conciliação com o ponto vem numa próxima etapa.
