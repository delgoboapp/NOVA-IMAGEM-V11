/* V14.6 • Proteção de dados: pontos de restauração, exportação e lixeira (tela Backup, só GESTOR) */
(function(){
  const $$=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtDT=iso=>{try{return new Date(iso).toLocaleString('pt-BR')}catch{return iso}};
  const fmtB=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
  const REASON={AUTO:'Automático',MANUAL:'Manual','PRE-RESTAURACAO':'Antes de restaurar',ATACADO:'Venda atacado'};
  const LABEL={orders:'Pedidos',quotes:'Orçamentos',clients:'Clientes',payables:'Contas a pagar',wholesaleSales:'Vendas atacado'};
  async function call(action,opts={}){
    const r=await fetch('/api/backups?action='+action+(opts.query||''),{method:opts.method||'GET',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:opts.body?JSON.stringify(opts.body):undefined});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.error||'Erro '+r.status);
    return j;
  }
  async function saveFile(action,query,name){
    const r=await fetch('/api/backups?action='+action+query,{headers:{Authorization:'Bearer '+token}});
    if(!r.ok){const j=await r.json().catch(()=>({}));return alert(j.error||'Falha no download.')}
    const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
  }
  function host(){
    const view=$$('view-backup');if(!view)return null;
    let box=$$('protecaoBox');
    if(!box){box=document.createElement('div');box.id='protecaoBox';view.appendChild(box)}
    return box;
  }
  async function render(){
    const box=host();if(!box)return;
    if(typeof isGestor==='function'&&!isGestor()){box.innerHTML='';return}
    box.dataset.ok='1';box.innerHTML='<div class="card" style="margin-top:16px"><p class="muted">Carregando proteção de dados…</p></div>';
    let s;try{s=await call('status')}catch(e){box.innerHTML='<div class="card" style="margin-top:16px"><b>Proteção de dados</b><p class="muted">Não foi possível carregar: '+esc(e.message)+'</p></div>';return}
    const c=s.current.counts||{};
    const kpis=Object.keys(LABEL).filter(k=>k in c).map(k=>`<div class="card" style="padding:10px 14px;min-width:120px"><div class="muted" style="font-size:12px">${LABEL[k]}</div><b style="font-size:20px">${c[k]}</b></div>`).join('');
    const warns=[];
    if(!s.secretConfigured)warns.push('A chave secreta de login (NOVA_IMAGEM_SECRET) não está configurada no Cloudflare: o sistema usa uma chave padrão pública no código. Configure uma chave própria longa.');
    if(!s.r2Bound)warns.push('O R2 (ANEXOS_R2) não está ligado: anexos não funcionam e a lixeira de anexos fica indisponível.');
    const snaps=s.snapshots.map(p=>`<tr><td>${fmtDT(p.created_at)}</td><td>${esc(REASON[p.reason]||p.reason)}</td><td>${esc(p.by_user||'-')}</td><td>${p.counts.orders??'-'} ped. • ${p.counts.quotes??'-'} orç. • ${p.counts.clients??'-'} cli.</td><td>${fmtB(p.gz_bytes||0)}</td><td style="white-space:nowrap"><button class="btn secondary" data-dl="${p.id}" data-dt="${esc(p.created_at.slice(0,10))}">Baixar</button> <button class="btn danger" data-rs="${p.id}" data-when="${esc(fmtDT(p.created_at))}">Restaurar</button></td></tr>`).join('');
    const trash=s.trash.map(t=>`<tr><td>${fmtDT(t.deleted_at)}</td><td>${esc(t.kind)}</td><td>${esc(t.nome||'-')}</td><td>${esc(t.deleted_by||'-')}</td><td><button class="btn secondary" data-tr="${t.id}">Recuperar</button></td></tr>`).join('');
    box.innerHTML=`<div class="card" style="margin-top:16px"><h2 style="margin:0 0 6px">Proteção de dados</h2>
      <p class="muted" style="margin:0 0 12px">O sistema guarda automaticamente pontos de restauração (antes de gravações importantes), bloqueia gravações que apagariam muitos registros de uma vez e envia anexos excluídos para uma lixeira.</p>
      ${warns.map(w=>`<div style="background:#fff4e5;border:1px solid #f0b35a;border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:14px">⚠️ ${esc(w)}</div>`).join('')}
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">${kpis}<div class="card" style="padding:10px 14px;min-width:120px"><div class="muted" style="font-size:12px">Tamanho dos dados</div><b style="font-size:20px">${fmtB(s.current.bytes)}</b></div></div>
      <div class="actions"><button id="protSnap" class="btn primary">Criar ponto de restauração agora</button><button id="protExport" class="btn secondary">Baixar estado atual (JSON)</button></div></div>
      <div class="card" style="margin-top:16px"><h3 style="margin:0 0 8px">Pontos de restauração (${s.snapshots.length})</h3>
      ${snaps?`<div style="overflow:auto"><table><thead><tr><th>Data</th><th>Origem</th><th>Por</th><th>Conteúdo</th><th>Tamanho</th><th></th></tr></thead><tbody>${snaps}</tbody></table></div>`:'<p class="muted">Nenhum ponto ainda. O primeiro é criado na próxima gravação — ou clique em “Criar ponto de restauração agora”.</p>'}
      <p class="muted" style="margin-top:10px;font-size:13px">Restaurar volta TODO o sistema (orçamentos, pedidos, clientes, financeiro…) ao momento escolhido. Antes de restaurar, o estado atual também é guardado — dá para desfazer.</p></div>
      <div class="card" style="margin-top:16px"><h3 style="margin:0 0 8px">Lixeira de anexos (${s.trash.length})</h3>
      ${trash?`<div style="overflow:auto"><table><thead><tr><th>Excluído em</th><th>Tipo</th><th>Arquivo</th><th>Por</th><th></th></tr></thead><tbody>${trash}</tbody></table></div>`:'<p class="muted">Nenhum anexo na lixeira.</p>'}</div>`;
    $$('protSnap').onclick=async()=>{try{await call('snapshot',{method:'POST'});render()}catch(e){alert(e.message)}};
    $$('protExport').onclick=()=>saveFile('export','','nova-imagem-estado-atual-'+new Date().toISOString().slice(0,10)+'.json');
    box.querySelectorAll('[data-dl]').forEach(b=>b.onclick=()=>saveFile('download','&id='+b.dataset.dl,'nova-imagem-ponto-'+b.dataset.dl+'-'+b.dataset.dt+'.json'));
    box.querySelectorAll('[data-rs]').forEach(b=>b.onclick=async()=>{
      if(!confirm('Restaurar o sistema para '+b.dataset.when+'?\n\nTudo que foi salvo DEPOIS desse momento deixará de aparecer (mas fica guardado em um ponto “Antes de restaurar”).'))return;
      if(prompt('Para confirmar, digite RESTAURAR')!=='RESTAURAR')return;
      try{await call('restore',{method:'POST',body:{id:Number(b.dataset.rs),confirm:'RESTAURAR'}});alert('Restauração concluída. O sistema será recarregado.');location.reload()}catch(e){alert(e.message)}
    });
    box.querySelectorAll('[data-tr]').forEach(b=>b.onclick=async()=>{try{await call('trash-restore',{method:'POST',body:{id:Number(b.dataset.tr)}});alert('Anexo recuperado.');render()}catch(e){alert(e.message)}});
  }
  window.ni146Render=render;
  // Não depende de setView: renderiza sempre que a tela Backup ficar ativa.
  try{
    const v=$$('view-backup');
    if(v){
      new MutationObserver(()=>{if(v.classList.contains('active')&&!$$('protecaoBox')?.dataset.ok){const b=host();if(b){b.dataset.ok='1';render().finally(()=>{});}}}).observe(v,{attributes:true,attributeFilter:['class']});
      v.addEventListener('ni146-hide',()=>{});
      if(v.classList.contains('active'))render();
    }
  }catch(e){console.warn('v146',e)}
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-view="backup"]'))setTimeout(()=>{const b=host();if(b&&!b.dataset.ok){b.dataset.ok='1';render()}},150)});
  const prev=window.setView||(typeof setView==='function'?setView:null);
  if(prev){
    const wrapped=function(id){const r=prev.apply(this,arguments);if(id==='backup')setTimeout(render,0);return r};
    try{setView=wrapped}catch{} window.setView=wrapped;
  }
})();
