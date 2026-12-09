// Contagem de visitas do portal público (V14.6).
// Antes, CADA visita ao site regravava o banco inteiro (o JSON com pedidos, clientes etc.),
// o que deixava tudo mais lento e causava o erro "Outra sessão alterou o banco" para a equipe.
// Agora cada visita só soma +1 em tabelas pequenas e separadas.

export const PORTAL_SLIM={migrated:true};

async function ensure(env){
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_portal_counters (kind TEXT NOT NULL, key TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(kind,key))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_portal_visitors (id TEXT PRIMARY KEY, first_day TEXT NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_meta (k TEXT PRIMARY KEY, v TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_cfg_visitors (id TEXT PRIMARY KEY, first_day TEXT NOT NULL)')
  ]);
}

const bump=(env,kind,key,n=1)=>env.DB.prepare('INSERT INTO ni_portal_counters(kind,key,count) VALUES(?,?,?) ON CONFLICT(kind,key) DO UPDATE SET count=count+excluded.count').bind(kind,String(key),Number(n)||0);

export async function recordEvent(env,{event,visitor,source}){
  await ensure(env);
  const day=new Date().toISOString().slice(0,10);
  const ops=[bump(env,'event',event)];
  if(event.startsWith('CONFIG_')){
    // Configurador de cortinas: contadores próprios, sem inflar as "interações" do portal.
    if(event==='CONFIG_VISITA'){ops.push(bump(env,'cfgdaily',day));if(visitor)ops.push(env.DB.prepare('INSERT OR IGNORE INTO ni_cfg_visitors(id,first_day) VALUES(?,?)').bind(visitor,day))}
    await env.DB.batch(ops);return;
  }
  if(event==='PAGE_VIEW')ops.push(bump(env,'total','views'),bump(env,'source',source),bump(env,'daily',day));
  else ops.push(bump(env,'total','interactions'));
  if(visitor)ops.push(env.DB.prepare('INSERT OR IGNORE INTO ni_portal_visitors(id,first_day) VALUES(?,?)').bind(visitor,day));
  await env.DB.batch(ops);
}

export async function portalMigrated(env){
  await ensure(env);
  return !!(await env.DB.prepare("SELECT v FROM ni_meta WHERE k='portal_migrated'").first());
}

// Copia, uma única vez, os números antigos (guardados no JSON) para as tabelas novas.
async function migrate(env,legacy){
  const a=legacy&&typeof legacy==='object'?legacy:{};
  const ops=[env.DB.prepare("INSERT INTO ni_meta(k,v) VALUES('portal_migrated',?)").bind(new Date().toISOString())];
  const add=(kind,obj)=>{for(const [k,v] of Object.entries(obj||{}))if(Number(v)>0)ops.push(bump(env,kind,k,Number(v)))};
  add('event',a.events);add('source',a.sources);add('daily',a.daily);
  if(Number(a.views)>0)ops.push(bump(env,'total','views',Number(a.views)));
  if(Number(a.interactions)>0)ops.push(bump(env,'total','interactions',Number(a.interactions)));
  const ids=(Array.isArray(a.visitorIds)?a.visitorIds:[]).filter(x=>typeof x==='string'&&x);
  for(let i=0;i<ids.length;i+=40){
    const chunk=ids.slice(i,i+40);
    ops.push(env.DB.prepare('INSERT OR IGNORE INTO ni_portal_visitors(id,first_day) VALUES '+chunk.map(()=>'(?,?)').join(',')).bind(...chunk.flatMap(id=>[id,'antes-v14.6'])));
  }
  try{await env.DB.batch(ops)}catch(e){if(!String(e?.message||'').includes('UNIQUE'))throw e}// outra sessão já migrou
}

/** Monta o mesmo formato que as telas do gestor já usam. */
export async function portalAnalyticsFor(env,db){
  if(!(await portalMigrated(env)))await migrate(env,db?.portalAnalytics);
  const {results=[]}=await env.DB.prepare('SELECT kind,key,count FROM ni_portal_counters').all();
  const visitors=await env.DB.prepare('SELECT COUNT(*) AS n FROM ni_portal_visitors').first();
  const cfgV=await env.DB.prepare('SELECT COUNT(*) AS n FROM ni_cfg_visitors').first();
  const out={cfg:{visitors:Number(cfgV?.n||0),daily:{}},views:0,visitors:Number(visitors?.n||0),interactions:0,events:{},sources:{},daily:{},visitorIds:[]};
  for(const r of results){
    const n=Number(r.count||0);
    if(r.kind==='total')out[r.key]=n;
    else if(r.kind==='cfgdaily')out.cfg.daily[r.key]=n;
    else if(r.kind==='event')out.events[r.key]=n;
    else if(r.kind==='source')out.sources[r.key]=n;
    else if(r.kind==='daily')out.daily[r.key]=n;
  }
  return out;
}
