/* V18.1.0 - Overview: VISITAS NO CONFIGURADOR DE CORTINAS */
(function(){
'use strict';
if(typeof renderPortalConfig!=='function')return;
const prev=renderPortalConfig;
renderPortalConfig=function(){
  const r=prev.apply(this,arguments);
  try{
    const box=document.getElementById('portalConfigAnalytics');if(!box||!isGestor())return r;
    box.querySelector('#niCfgVisitas')?.remove();
    const a=db.portalAnalytics||{},ev=a.events||{},c=a.cfg||{},daily=c.daily||{};
    const visitas=ev.CONFIG_VISITA||0,ini=ev.CONFIG_INICIOU||0,env=ev.CONFIG_ENVIOU||0;
    const pct=(x,y)=>y?Math.round(x/y*100)+'%':'-';
    const kp=[['Visitas',visitas],['Visitantes únicos',c.visitors||0],['Iniciaram o passo a passo',ini],['Cotações enviadas',env],['Conversão (enviaram / visitas)',pct(env,visitas)]];
    const days=Object.entries(daily).sort((x,y)=>y[0].localeCompare(x[0])).slice(0,10);
    const d=document.createElement('div');d.id='niCfgVisitas';d.style.marginTop='18px';
    d.innerHTML=`<div class="card"><div class="card-title">VISITAS NO CONFIGURADOR DE CORTINAS</div><div class="kpis">${kp.map(x=>`<div class="kpi"><span>${esc(x[0])}</span><strong>${esc(x[1])}</strong></div>`).join('')}</div><div style="margin-top:14px"><div class="card-title">Visitas por dia</div>${days.length?days.map(([k,v])=>`<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eee"><span>${esc(k)}</span><strong>${v}</strong></div>`).join(''):'<p class="muted">As visitas ao configurador aparecerão aqui a partir de agora.</p>'}</div></div>`;
    box.append(d);
  }catch(e){console.warn('visitas configurador',e)}
  return r;
};
})();
