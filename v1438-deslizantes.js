/* Nova Imagem V19.0.0 — deslizantes WAVE.
   Regra: 1 deslizante a cada 5 cm da largura pronta, por camada WAVE.
   Cortina completa de 3 m (acabamento e forro WAVE): 60 + 60 = 120.
   Em L, cada lado é arredondado para cima. Não altera quantidades manuais. */
(function(){'use strict';
  const previousCalc=calcEnvironment;
  calcEnvironment=function(e){
    const c=previousCalc(e);if(!c)return c;
    const fw=!!c.finishCalc&&e.finishPleat==='WAVE';
    const lw=!!c.liningCalc&&e.liningPleat==='WAVE';
    if(!fw&&!lw)return c;
    const segments=e.angle&&Number(e.angleA)>0&&Number(e.angleB)>0
      ?[Number(e.angleA),Number(e.angleB)]:[Number(e.width||0)];
    const perLayer=segments.reduce((s,w)=>s+Math.ceil(Math.max(0,w)/5),0);
    const finishQty=fw?perLayer:0;
    const liningQty=lw?perLayer:0;
    const oldPrice=Number(c.sliderCost||0);
    const finishPrice=Number(db.priceConfig?.sliders?.finish||0);
    const liningPrice=Number(db.priceConfig?.sliders?.lining||0);
    const newPrice=finishQty*finishPrice+liningQty*liningPrice;
    c.finishSliders=finishQty;c.liningSliders=liningQty;
    c.sliderQtyPerLayer=perLayer;c.sliderCost=newPrice;
    const delta=newPrice-oldPrice;
    c.base4=Number(c.base4||0)+delta;
    const terms=db.priceConfig?.terms||{};
    c.cash=c.base4*(1-Number(terms.cashDiscountPct||0)/100);
    c.p18=c.base4*(1+Number(terms.p18AddPct||0)/100);
    return c;
  };
})();
