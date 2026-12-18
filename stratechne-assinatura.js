/* V20.0 — Assinatura STRATÉCHNE e versão correta no rodapé/aba.
   Scripts antigos (mp-*.js) carimbam a versão deles (ex.: V19.3.3) até ~1,8 s depois de abrir;
   este roda por último e deixa a versão e a assinatura certas. */
(function(){
'use strict';
const VERSION='V20.0',SIGN='Desenvolvido por STRATÉCHNE';
function stamp(){
  try{companySettings().version=VERSION}catch(_){}
  document.querySelectorAll('.footer span').forEach(s=>{
    if(/ERP V[\d.]+/.test(s.textContent))s.textContent=s.textContent.replace(/ERP V[\d.]+/,'ERP '+VERSION).replace(/ERIC DELGOBO\s*[–-]\s*SOLUÇÕES EM TECNOLOGIA/i,SIGN);
  });
  document.querySelectorAll('.footer span').forEach(s=>{
    if(/STRATÉCHNE/.test(s.textContent)&&!s.querySelector('.sn-logo')){
      const img=document.createElement('img');img.className='sn-logo';img.src='/promo/logos/stratechne.png';img.alt='Stratéchne';
      img.style.cssText='height:16px;width:auto;vertical-align:middle;margin-left:6px';s.appendChild(img);
    }
  });
  document.querySelectorAll('.ni-home-intro strong').forEach(e=>{e.textContent='ERP NOVA IMAGEM • '+VERSION});
  document.title=document.title.replace(/V\d+(\.\d+)+/,VERSION);
  document.querySelectorAll('.login-version').forEach(e=>{e.innerHTML=e.innerHTML.replace(/V\d+(\.\d+)+/,VERSION)});
}
stamp();[600,1300,1900,2600,4000].forEach(t=>setTimeout(stamp,t));
})();
