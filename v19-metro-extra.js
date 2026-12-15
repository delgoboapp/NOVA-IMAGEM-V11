/* NOVA IMAGEM V19.4.3 — 1 metro a mais de tecido por camada.
   Regra: todo tecido de ACABAMENTO e de FORRO recebe +1,00 m sobre o consumo calculado
   (ex.: 9,50 m -> 10,50 m; 4,20 m -> 5,20 m), para a cortina fechar.
   Exceção: BLACKOUT 100% (LEVE, PESADO e WIDE) não recebe o metro extra.
   Vale só para orçamentos novos: orçamentos já existentes não mudam.
   Carregado por último entre os ajustes de cálculo: vale depois da regra WAVE,
   entra no preço do ambiente e na lista de materiais do pedido.
   A mão de obra de prega continua sobre o consumo sem o metro extra. */
(function(){
'use strict';
const EXTRA_M=1;
const isBlackout100=calc=>[calc?.officialName,calc?.name]
  .map(x=>norm(x).normalize('NFD').replace(/[̀-ͯ]/g,''))
  .some(n=>/BLACK\s*OUT\s*100/.test(n));
// Só daqui pra frente: o ambiente leva a marca extraMeterRule quando nasce num orçamento novo
// (ou num orçamento que já nasceu com a regra). Orçamentos antigos não recebem a marca e não mudam.
const draftHasRule=()=>{try{return draft?.numero==null||(draft?.environments||[]).some(x=>x?.extraMeterRule)}catch(_){return false}};
const prevForm=envFromForm;
envFromForm=function(){
  const e=prevForm.apply(this,arguments);if(!e)return e;
  try{
    let rule;
    if(quoteEditingEnvironmentId){const saved=(draft?.environments||[]).find(x=>String(x.id)===String(quoteEditingEnvironmentId));rule=saved?!!saved.extraMeterRule:draftHasRule()}
    else rule=draftHasRule();
    if(rule)e.extraMeterRule=1;else delete e.extraMeterRule;
  }catch(err){console.warn('V19.4.3 marca metro extra',err)}
  return e;
};
function addExtra(calc){
  if(!calc||calc.extraMeterApplied||isBlackout100(calc))return 0;
  calc.consumption=Math.round((Number(calc.consumption||0)+EXTRA_M)*100)/100;
  calc.cost=calc.consumption*Number(calc.unitPrice||0);
  calc.extraMeterApplied=true;calc.extraMeters=EXTRA_M;
  return EXTRA_M*Number(calc.unitPrice||0);
}
const prevCalc=calcEnvironment;
calcEnvironment=function(e){
  const c=prevCalc.apply(this,arguments);if(!c||!e?.extraMeterRule)return c;
  let delta=0;
  try{
    if(c.finishCalc){c.finishCalc={...c.finishCalc};delta+=addExtra(c.finishCalc)}
    if(c.liningCalc){c.liningCalc={...c.liningCalc};delta+=addExtra(c.liningCalc)}
    if(delta){
      const terms=db.priceConfig?.terms||{};
      c.base4=Number(c.base4||0)+delta;
      c.cash=c.base4*(1-Number(terms.cashDiscountPct||0)/100);
      c.p18=c.base4*(1+Number(terms.p18AddPct||0)/100);
    }
  }catch(err){console.warn('V19.4.3 metro extra de tecido',err)}
  return c;
};
})();
