// AGROVELYX 2.4 — Importação do S4 (planilhas), entrada de NF-e (XML) e estoque de insumos.
// Toda operação fica restrita à organização/granja da sessão autenticada.
const ok=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const fail=(m,s=400)=>ok({error:m},s);
const uuid=()=>crypto.randomUUID();
const clean=(v,n=200)=>v===null||v===undefined?'':String(v).trim().slice(0,n);
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toUpperCase().replace(/\s+/g,' ');
const digits=s=>String(s||'').replace(/\D/g,'');
const num=v=>{const n=typeof v==='number'?v:Number(String(v??'').replace(',','.'));return Number.isFinite(n)?n:NaN;};
const isoDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
const round=(n,d=6)=>Math.round(n*10**d)/10**d;

function permissions(db,u){const cache=new Map();return async(module,action='write')=>{if(['OWNER','ADMIN'].includes(u.role))return true;const code=`${module}:${action}`;if(!cache.has(code)){const r=await db.prepare('SELECT up.allowed FROM user_permissions up JOIN access_permissions p ON p.id=up.permission_id WHERE up.user_id=? AND up.organization_id=? AND p.permission_code=?').bind(u.user_id,u.organization_id,code).first();cache.set(code,r?.allowed===1);}return cache.get(code);};}
const auditStmt=(db,u,module,entity,id,action)=>db.prepare('INSERT INTO audit_logs(id,organization_id,farm_id,user_id,action_type,module_name,entity_type,entity_id,occurred_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(uuid(),u.organization_id,u.farm_id,u.user_id,action,module,entity,id,new Date().toISOString());
const insertRecord=(db,u,type,id,payload)=>db.prepare('INSERT INTO erp_records(id,organization_id,farm_id,record_type,payload_json,created_by,updated_by) VALUES(?,?,?,?,?,?,?)').bind(id,u.organization_id,u.farm_id,type,JSON.stringify(payload),u.user_id,u.user_id);
const updateRecord=(db,u,id,payload)=>db.prepare('UPDATE erp_records SET payload_json=?,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND organization_id=? AND farm_id=?').bind(JSON.stringify(payload),u.user_id,id,u.organization_id,u.farm_id);
async function recordsOf(db,u,type){const rows=(await db.prepare('SELECT id,payload_json FROM erp_records WHERE organization_id=? AND farm_id=? AND record_type=?').bind(u.organization_id,u.farm_id,type).all()).results;const out=[];for(const r of rows){try{out.push({id:r.id,value:JSON.parse(r.payload_json)})}catch{}}return out;}

/* ------------------------------------------------------------------ */
/* Importação S4: upsert idempotente (reimportar não duplica)          */
/* ------------------------------------------------------------------ */
const IMPORT_TYPES={
 'Animais e lotes':v=>norm(v['Identificação interna']),
 'Inspeção de leitoas':v=>v._chave_importacao?norm(v._chave_importacao):'',
 'Lotes e movimentações':v=>v['Tipo de registro']==='Lote'?norm(v['Código do lote']):'',
 'Mapa de produção':v=>norm(v['Ano-Semana']),
 'Alertas S4':v=>norm(`${v['Relatório']}|${v['Data de exportação']}`),
 'Parâmetros de produção':v=>norm(v['Ano'])
};
// Dados lançados/movimentados no AGROVELYX têm prioridade sobre o S4.
const PROTECTED={'Animais e lotes':['Fase atual','Lote atual','Baia / localização','Situação','Sexo','Data de nascimento','Brinco'],'Lotes e movimentações':['Situação do lote','Destino / instalação']};
function validValue(type,value){if(!value||typeof value!=='object'||Array.isArray(value))return false;for(const [k,v] of Object.entries(value)){if(typeof k!=='string'||k.length>100)return false;if(v!==null&&typeof v==='object'){if(!(type==='Alertas S4'&&k==='Itens'&&Array.isArray(v)))return false;}}return JSON.stringify(value).length<=120000;}
async function importRecords(req,db,u,can){
 const b=await req.json();const type=clean(b.type,80);const keyOf=IMPORT_TYPES[type];
 if(!keyOf)return fail('Tipo de importação não suportado.');
 if(!await can(type))return fail(`Sem permissão de cadastro em ${type}.`,403);
 const items=b.items;if(!Array.isArray(items)||!items.length||items.length>40)return fail('Envie de 1 a 40 registros por lote de importação.');
 const existing=new Map();for(const r of await recordsOf(db,u,type)){const k=keyOf(r.value);if(k&&!existing.has(k))existing.set(k,r);}
 let animalsByCode=null;
 if(type==='Inspeção de leitoas'){animalsByCode=new Map();for(const a of await recordsOf(db,u,'Animais e lotes'))animalsByCode.set(norm(a.value['Identificação interna']),a);}
 const stmts=[],now=new Date().toISOString();let created=0,updated=0,unchanged=0;const saved=[];
 for(const raw of items){
  const value=raw&&raw.value;if(!validValue(type,value))return fail('Registro inválido na importação.');
  const key=keyOf(value);if(!key)return fail('Registro sem chave de identificação.');
  const incoming={};for(const [k,v] of Object.entries(value)){if(k==='_id')continue;incoming[k]=typeof v==='string'?v.trim().slice(0,500):v;}
  if(animalsByCode){const a=animalsByCode.get(norm(incoming['Identificação interna']));if(a){incoming['Animal ID']=a.id;incoming['Brinco']=incoming['Brinco']||a.value.Brinco||'';}}
  const found=existing.get(key);
  if(found){
   const merged={...found.value};const keep=new Set(PROTECTED[type]||[]);let changed=false;
   for(const [k,v] of Object.entries(incoming)){if(v===''||v===null||v===undefined)continue;if(keep.has(k)&&merged[k]!==undefined&&merged[k]!=='')continue;if(JSON.stringify(merged[k])!==JSON.stringify(v)){merged[k]=v;changed=true;}}
   if(!changed){unchanged++;saved.push(found.value);continue;}
   merged._id=found.id;merged._updated=now;stmts.push(updateRecord(db,u,found.id,merged));updated++;found.value=merged;saved.push(merged);
  }else{
   const id=uuid();const rec={...incoming,_id:id,_created:now,_updated:now};stmts.push(insertRecord(db,u,type,id,rec));existing.set(key,{id,value:rec});created++;saved.push(rec);
  }
 }
 if(stmts.length){stmts.push(auditStmt(db,u,type,'erp_records',saved[0]?._id||'importacao','IMPORT_S4'));await db.batch(stmts);}
 return ok({ok:true,created,updated,unchanged,records:saved});
}

/* ------------------------------------------------------------------ */
/* NF-e: entrada por XML e direcionamento para o estoque correto       */
/* ------------------------------------------------------------------ */
const CATEGORIES={
 'Ingrediente de ração':{destination:'INGREDIENTE',area:'Fábrica de ração'},
 'Ração pronta':{destination:'INSUMO',area:'Ração pronta'},
 'Medicamento':{destination:'INSUMO',area:'Farmácia'},
 'Vacina':{destination:'INSUMO',area:'Farmácia'},
 'Material veterinário':{destination:'INSUMO',area:'Farmácia'},
 'Sêmen':{destination:'INSUMO',area:'Reprodução'},
 'Material de inseminação':{destination:'INSUMO',area:'Reprodução'},
 'Limpeza e desinfecção':{destination:'INSUMO',area:'Almoxarifado'},
 'EPI e uniformes':{destination:'INSUMO',area:'Almoxarifado'},
 'Peças e manutenção':{destination:'INSUMO',area:'Almoxarifado'},
 'Combustível e lubrificante':{destination:'INSUMO',area:'Almoxarifado'},
 'Outros insumos':{destination:'INSUMO',area:'Almoxarifado'},
 'Não estocar':{destination:'IGNORAR',area:''}
};
async function invoiceOf(db,u,id){return db.prepare('SELECT * FROM agv24_invoices WHERE id=? AND organization_id=? AND farm_id=?').bind(id,u.organization_id,u.farm_id).first();}
async function nfeStart(req,db,u,can){
 if(!await can('Entrada de NF-e (XML)'))return fail('Sem permissão para dar entrada em notas.',403);
 const b=await req.json(),h=b.header||{};const key=digits(h.accessKey);
 if(key.length!==44)return fail('Chave de acesso da NF-e inválida (precisa ter 44 dígitos).');
 const itemsCount=Math.trunc(num(h.itemsCount));if(!(itemsCount>0&&itemsCount<=990))return fail('Quantidade de itens inválida.');
 const old=await db.prepare('SELECT id,status,imported_at FROM agv24_invoices WHERE farm_id=? AND access_key=?').bind(u.farm_id,key).first();
 if(old&&old.status==='CONCLUIDA')return fail(`Esta NF-e já foi importada em ${String(old.imported_at).slice(0,10).split('-').reverse().join('/')}. Nada foi lançado de novo.`,409);
 if(old){const done=(await db.prepare('SELECT item_number FROM agv24_invoice_items WHERE invoice_id=?').bind(old.id).all()).results.map(r=>r.item_number);return ok({ok:true,invoiceId:old.id,resumed:true,doneItems:done});}
 const xml=typeof b.xml==='string'&&b.xml.length<=700000?b.xml:null;const id=uuid();
 const stmts=[db.prepare('INSERT INTO agv24_invoices(id,organization_id,farm_id,access_key,number,series,issue_date,supplier_name,supplier_doc,total_value,items_count,xml_text,imported_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,u.organization_id,u.farm_id,key,clean(h.number,20),clean(h.series,10),isoDate(h.issueDate)?h.issueDate:null,clean(h.supplierName,160),digits(h.supplierDoc),Math.max(0,num(h.totalValue)||0),itemsCount,xml,u.user_id)];
 // Fornecedor no cadastro comercial (por CNPJ/CPF), sem duplicar.
 const doc=digits(h.supplierDoc);if(doc){const sup=(await recordsOf(db,u,'Fornecedores')).find(r=>digits(r.value['CNPJ / CPF'])===doc);if(!sup){const sid=uuid();stmts.push(insertRecord(db,u,'Fornecedores',sid,{_id:sid,'Nome / razão social':clean(h.supplierName,160),'CNPJ / CPF':clean(h.supplierDocFormatted||h.supplierDoc,30),'Categoria':'Fornecedor de insumos (NF-e)','Observações':'Cadastrado automaticamente pela entrada de NF-e',_created:new Date().toISOString()}));}}
 await db.batch(stmts);return ok({ok:true,invoiceId:id,resumed:false,doneItems:[]},201);
}
async function nfeItems(req,db,u,can){
 if(!await can('Entrada de NF-e (XML)'))return fail('Sem permissão para dar entrada em notas.',403);
 const b=await req.json();const inv=await invoiceOf(db,u,clean(b.invoiceId,80));if(!inv)return fail('Nota não encontrada nesta granja.',404);if(inv.status!=='IMPORTANDO')return fail('Esta nota já foi concluída.',409);
 const items=b.items;if(!Array.isArray(items)||!items.length||items.length>8)return fail('Envie de 1 a 8 itens por etapa.');
 const done=new Set((await db.prepare('SELECT item_number FROM agv24_invoice_items WHERE invoice_id=?').bind(inv.id).all()).results.map(r=>r.item_number));
 const stmts=[],now=new Date().toISOString(),supplyCache=new Map();let processed=0;
 let fabSuppliers=null,fabIngredients=null,fabSupplierId=null,fabSupplierName=clean(inv.supplier_name,160)||'Fornecedor da NF-e';
 const ensureFabSupplier=async()=>{if(fabSupplierId)return fabSupplierId;fabSuppliers=fabSuppliers||await recordsOf(db,u,'Fornecedores da fábrica');const doc=digits(inv.supplier_doc);let s=fabSuppliers.find(r=>doc&&digits(r.value.CNPJ)===doc)||fabSuppliers.find(r=>norm(r.value.Nome)===norm(fabSupplierName));if(s){fabSupplierId=s.id;fabSupplierName=s.value.Nome||fabSupplierName;return fabSupplierId;}fabSupplierId=uuid();stmts.push(insertRecord(db,u,'Fornecedores da fábrica',fabSupplierId,{_id:fabSupplierId,Nome:fabSupplierName,CNPJ:inv.supplier_doc||'',Contato:'',Observações:'Cadastrado pela entrada de NF-e',_created:now}));fabSuppliers.push({id:fabSupplierId,value:{Nome:fabSupplierName,CNPJ:inv.supplier_doc}});return fabSupplierId;};
 for(const it of items){
  const n=Math.trunc(num(it.itemNumber));if(!(n>0))return fail('Número de item inválido.');if(done.has(n))continue;
  const category=clean(it.category,60);const cfg=CATEGORIES[category];if(!cfg)return fail(`Categoria inválida no item ${n}.`);
  const qty=num(it.quantity),factor=num(it.factor),total=Math.max(0,num(it.totalValue)||0);const desc=clean(it.description,200);if(!desc)return fail(`Item ${n} sem descrição.`);
  const target=clean(it.targetName,160)||desc;let baseUnit=clean(it.baseUnit,12)||clean(it.unit,12)||'UN';
  if(cfg.destination!=='IGNORAR'&&!(qty>0&&factor>0))return fail(`Item ${n}: quantidade e fator de conversão precisam ser maiores que zero.`);
  if(cfg.destination==='INGREDIENTE')baseUnit='kg';
  const baseQty=cfg.destination==='IGNORAR'?0:round(qty*factor,4);const expiry=isoDate(it.expiry)?it.expiry:null,batch=clean(it.batch,80);
  const itemId=uuid();
  stmts.push(db.prepare('INSERT INTO agv24_invoice_items(id,invoice_id,farm_id,item_number,product_code,description,ncm,cfop,unit,quantity,unit_value,total_value,category,destination,target_name,factor,base_qty,base_unit,batch,expiry) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(itemId,inv.id,u.farm_id,n,clean(it.productCode,60),desc,digits(it.ncm).slice(0,8),digits(it.cfop).slice(0,4),clean(it.unit,12),Number.isFinite(qty)?qty:0,Math.max(0,num(it.unitValue)||0),total,category,cfg.destination,target,Number.isFinite(factor)&&factor>0?factor:1,baseQty,baseUnit,batch,expiry));
  if(cfg.destination==='INSUMO'){
   const nname=norm(target),ck=nname+'|'+baseUnit.toUpperCase();let sid=supplyCache.get(ck);
   if(!sid){const row=await db.prepare('SELECT id FROM agv24_supply_items WHERE farm_id=? AND normalized_name=? AND upper(base_unit)=?').bind(u.farm_id,nname,baseUnit.toUpperCase()).first();if(row)sid=row.id;else{sid=uuid();stmts.push(db.prepare('INSERT INTO agv24_supply_items(id,organization_id,farm_id,name,normalized_name,category,stock_area,base_unit) VALUES(?,?,?,?,?,?,?,?)').bind(sid,u.organization_id,u.farm_id,target,nname,category,cfg.area,baseUnit));}supplyCache.set(ck,sid);}
   const lotId=uuid();const cost=baseQty>0?round(total/baseQty,6):0;
   stmts.push(db.prepare('INSERT INTO agv24_supply_lots(id,organization_id,farm_id,item_id,invoice_id,invoice_item_id,batch,expiry,received_qty,remaining_qty,unit_cost) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(lotId,u.organization_id,u.farm_id,sid,inv.id,itemId,batch,expiry,baseQty,baseQty,cost));
   stmts.push(db.prepare('INSERT INTO agv24_supply_ledger(id,organization_id,farm_id,item_id,lot_id,source_type,source_id,delta,reason,destination,actor_user_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(uuid(),u.organization_id,u.farm_id,sid,lotId,'NFE',itemId,baseQty,`NF-e ${inv.number||''} item ${n}`,cfg.area,u.user_id));
  }
  if(cfg.destination==='INGREDIENTE'){
   const supId=await ensureFabSupplier();fabIngredients=fabIngredients||await recordsOf(db,u,'Ingredientes por fornecedor');
   let ing=fabIngredients.find(r=>r.value['Fornecedor ID']===supId&&norm(r.value['Nome do ingrediente'])===norm(target));
   if(!ing){const iid=uuid();ing={id:iid,value:{_id:iid,'Nome do ingrediente':target,'Fornecedor ID':supId,Fornecedor:fabSupplierName,Unidade:'kg',_created:now}};stmts.push(insertRecord(db,u,'Ingredientes por fornecedor',iid,ing.value));fabIngredients.push(ing);}
   const purchaseId=uuid(),lotId=uuid(),unitCost=baseQty>0?round(total/baseQty,6):0;
   const purchase={_id:purchaseId,'Número da compra':`NF ${inv.number||''}/${n}`,'Fornecedor ID':supId,Fornecedor:fabSupplierName,'Ingrediente ID':ing.id,Ingrediente:target,'Quantidade (kg)':baseQty,'Preço unitário (R$/kg)':unitCost,'Data de compra':inv.issue_date||now.slice(0,10),'NF-e':inv.number||'','Chave NF-e':inv.access_key,'Situação':'Recebido','Recebido em':now,'Recebido por usuário':u.username,'Origem':'Entrada de NF-e (XML)','Gerado por':u.username,_created:now};
   stmts.push(insertRecord(db,u,'Compra de ingredientes',purchaseId,purchase));
   stmts.push(db.prepare("INSERT INTO agv23_purchase_states(farm_id,record_id,status,changed_by) VALUES(?,?,'RECEBIDO',?)").bind(u.farm_id,purchaseId,u.user_id));
   stmts.push(db.prepare('INSERT INTO agv23_ingredient_lots(id,organization_id,farm_id,purchase_id,ingredient_name,supplier_id,received_kg,remaining_kg,unit_cost) VALUES(?,?,?,?,?,?,?,?,?)').bind(lotId,u.organization_id,u.farm_id,purchaseId,norm(target),supId,baseQty,baseQty,unitCost));
   stmts.push(db.prepare('INSERT INTO agv23_stock_ledger(id,organization_id,farm_id,ingredient_name,ingredient_lot_id,source_type,source_id,delta_kg,actor_user_id) VALUES(?,?,?,?,?,?,?,?,?)').bind(uuid(),u.organization_id,u.farm_id,norm(target),lotId,'RECEBIMENTO',purchaseId,baseQty,u.user_id));
  }
  const code=clean(it.productCode,60),doc=digits(inv.supplier_doc);
  if(code&&doc)stmts.push(db.prepare(`INSERT INTO agv24_product_map(farm_id,supplier_doc,product_code,category,destination,target_name,factor,base_unit) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(farm_id,supplier_doc,product_code) DO UPDATE SET category=excluded.category,destination=excluded.destination,target_name=excluded.target_name,factor=excluded.factor,base_unit=excluded.base_unit,updated_at=CURRENT_TIMESTAMP`).bind(u.farm_id,doc,code,category,cfg.destination,target,Number.isFinite(factor)&&factor>0?factor:1,baseUnit));
  done.add(n);processed++;
 }
 if(stmts.length){stmts.push(auditStmt(db,u,'Entrada de NF-e (XML)','agv24_invoices',inv.id,'NFE_ITEMS'));await db.batch(stmts);}
 return ok({ok:true,processed});
}
async function nfeFinish(req,db,u,can){
 if(!await can('Entrada de NF-e (XML)'))return fail('Sem permissão.',403);
 const b=await req.json();const inv=await invoiceOf(db,u,clean(b.invoiceId,80));if(!inv)return fail('Nota não encontrada.',404);
 const c=await db.prepare('SELECT COUNT(*) n FROM agv24_invoice_items WHERE invoice_id=?').bind(inv.id).first();
 if((c?.n||0)<inv.items_count)return fail(`Faltam ${inv.items_count-(c?.n||0)} item(ns) desta nota. Importe novamente o mesmo XML para concluir.`,409);
 await db.batch([db.prepare("UPDATE agv24_invoices SET status='CONCLUIDA' WHERE id=? AND farm_id=?").bind(inv.id,u.farm_id),auditStmt(db,u,'Entrada de NF-e (XML)','agv24_invoices',inv.id,'NFE_DONE')]);
 return ok({ok:true});
}
async function nfeList(db,u,can){
 if(!await can('Entrada de NF-e (XML)','read')&&!await can('Entrada de NF-e (XML)'))return fail('Sem permissão.',403);
 const inv=(await db.prepare('SELECT id,access_key,number,series,issue_date,supplier_name,supplier_doc,total_value,items_count,status,imported_at FROM agv24_invoices WHERE organization_id=? AND farm_id=? ORDER BY imported_at DESC LIMIT 100').bind(u.organization_id,u.farm_id).all()).results;
 return ok({invoices:inv});
}
async function nfeDetail(db,u,url,can){
 if(!await can('Entrada de NF-e (XML)','read')&&!await can('Entrada de NF-e (XML)'))return fail('Sem permissão.',403);
 const inv=await invoiceOf(db,u,clean(url.searchParams.get('id'),80));if(!inv)return fail('Nota não encontrada.',404);
 const items=(await db.prepare('SELECT item_number,product_code,description,ncm,unit,quantity,unit_value,total_value,category,destination,target_name,factor,base_qty,base_unit,batch,expiry FROM agv24_invoice_items WHERE invoice_id=? ORDER BY item_number').bind(inv.id).all()).results;
 delete inv.xml_text;return ok({invoice:inv,items});
}
async function nfeMap(db,u,url){
 const doc=digits(url.searchParams.get('supplier'));if(!doc)return ok({map:[]});
 const rows=(await db.prepare('SELECT product_code,category,destination,target_name,factor,base_unit FROM agv24_product_map WHERE farm_id=? AND supplier_doc=?').bind(u.farm_id,doc).all()).results;
 const known=await db.prepare('SELECT COUNT(*) n FROM agv24_invoices WHERE farm_id=? AND access_key=? AND status=?').bind(u.farm_id,digits(url.searchParams.get('key')),'CONCLUIDA').first();
 return ok({map:rows,alreadyImported:(known?.n||0)>0});
}

/* ------------------------------------------------------------------ */
/* Estoque de insumos                                                   */
/* ------------------------------------------------------------------ */
async function stockView(db,u,can){
 if(!await can('Estoque de insumos','read')&&!await can('Estoque de insumos'))return fail('Sem permissão.',403);
 const items=(await db.prepare(`SELECT i.id,i.name,i.category,i.stock_area,i.base_unit,i.min_qty,COALESCE(SUM(l.remaining_qty),0) balance,COALESCE(SUM(l.remaining_qty*l.unit_cost),0) value,MIN(CASE WHEN l.remaining_qty>0 THEN l.expiry END) next_expiry,COUNT(CASE WHEN l.remaining_qty>0 THEN 1 END) open_lots FROM agv24_supply_items i LEFT JOIN agv24_supply_lots l ON l.item_id=i.id AND l.farm_id=i.farm_id WHERE i.organization_id=? AND i.farm_id=? GROUP BY i.id ORDER BY i.stock_area,i.name`).bind(u.organization_id,u.farm_id).all()).results;
 const lots=(await db.prepare(`SELECT l.id,l.item_id,l.batch,l.expiry,l.received_qty,l.remaining_qty,l.unit_cost,l.received_at,v.number invoice_number,v.supplier_name FROM agv24_supply_lots l LEFT JOIN agv24_invoices v ON v.id=l.invoice_id WHERE l.organization_id=? AND l.farm_id=? AND l.remaining_qty>0 ORDER BY l.expiry IS NULL,l.expiry,l.received_at`).bind(u.organization_id,u.farm_id).all()).results;
 const moves=(await db.prepare(`SELECT g.created_at,g.source_type,g.delta,g.reason,g.destination,i.name,i.base_unit,u.display_name actor FROM agv24_supply_ledger g JOIN agv24_supply_items i ON i.id=g.item_id LEFT JOIN app_users u ON u.id=g.actor_user_id WHERE g.organization_id=? AND g.farm_id=? ORDER BY g.created_at DESC LIMIT 150`).bind(u.organization_id,u.farm_id).all()).results;
 return ok({items,lots,moves});
}
async function stockOut(req,db,u,can){
 if(!await can('Estoque de insumos'))return fail('Sem permissão para movimentar o estoque.',403);
 const b=await req.json();const itemId=clean(b.itemId,80),qty=num(b.qty),reason=clean(b.reason,300),dest=clean(b.destination,160),date=clean(b.date,10);
 if(!itemId||!(qty>0)||!reason)return fail('Informe item, quantidade e motivo da saída.');if(date&&!isoDate(date))return fail('Data inválida.');
 const item=await db.prepare('SELECT id,name,base_unit FROM agv24_supply_items WHERE id=? AND organization_id=? AND farm_id=?').bind(itemId,u.organization_id,u.farm_id).first();if(!item)return fail('Item não encontrado nesta granja.',404);
 const lots=(await db.prepare('SELECT id,remaining_qty,expiry FROM agv24_supply_lots WHERE item_id=? AND farm_id=? AND remaining_qty>0 ORDER BY expiry IS NULL,expiry,received_at').bind(itemId,u.farm_id).all()).results;
 let left=qty;const stmts=[],src=uuid(),used=[];
 for(const l of lots){if(left<=1e-9)break;const take=Math.min(left,l.remaining_qty);left=round(left-take,6);used.push({lot:l.id,qty:take,expiry:l.expiry});
  stmts.push(db.prepare('UPDATE agv24_supply_lots SET remaining_qty=round(remaining_qty-?,6) WHERE id=? AND farm_id=? AND remaining_qty>=?-0.000001').bind(take,l.id,u.farm_id,take));
  stmts.push(db.prepare('INSERT INTO agv24_supply_ledger(id,organization_id,farm_id,item_id,lot_id,source_type,source_id,delta,reason,destination,actor_user_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(uuid(),u.organization_id,u.farm_id,itemId,l.id,'SAIDA',src,-take,(date?date+' · ':'')+reason,dest,u.user_id));}
 if(left>1e-6)return fail(`Saldo insuficiente de ${item.name}. Faltam ${left.toLocaleString('pt-BR')} ${item.base_unit}.`,409);
 stmts.push(auditStmt(db,u,'Estoque de insumos','agv24_supply_items',itemId,'STOCK_OUT'));
 try{await db.batch(stmts);}catch(e){return fail('Saída não registrada: o saldo mudou durante a operação. Atualize a tela e tente de novo.',409);}
 return ok({ok:true,used});
}
async function stockMin(req,db,u,can){
 if(!await can('Estoque de insumos'))return fail('Sem permissão.',403);
 const b=await req.json(),min=num(b.minQty);if(!(min>=0))return fail('Estoque mínimo inválido.');
 const r=await db.prepare('UPDATE agv24_supply_items SET min_qty=? WHERE id=? AND organization_id=? AND farm_id=?').bind(min,clean(b.itemId,80),u.organization_id,u.farm_id).run();
 if(!r.meta?.changes)return fail('Item não encontrado.',404);return ok({ok:true});
}

export async function handleV24(req,db,u,url){
 const can=permissions(db,u),p=url.pathname,m=req.method;
 try{
  if(p==='/api/v24/import'&&m==='POST')return await importRecords(req,db,u,can);
  if(p==='/api/v24/nfe/start'&&m==='POST')return await nfeStart(req,db,u,can);
  if(p==='/api/v24/nfe/items'&&m==='POST')return await nfeItems(req,db,u,can);
  if(p==='/api/v24/nfe/finish'&&m==='POST')return await nfeFinish(req,db,u,can);
  if(p==='/api/v24/nfe/list'&&m==='GET')return await nfeList(db,u,can);
  if(p==='/api/v24/nfe/detail'&&m==='GET')return await nfeDetail(db,u,url,can);
  if(p==='/api/v24/nfe/map'&&m==='GET')return await nfeMap(db,u,url);
  if(p==='/api/v24/stock'&&m==='GET')return await stockView(db,u,can);
  if(p==='/api/v24/stock/out'&&m==='POST')return await stockOut(req,db,u,can);
  if(p==='/api/v24/stock/min'&&m==='POST')return await stockMin(req,db,u,can);
  return fail('Rota não encontrada.',404);
 }catch(e){console.error('AGV24',e?.message);const msg=String(e?.message||'');if(/no such table: agv24_/i.test(msg))return fail('Execute a migração 017 no D1 antes de usar a entrada de NF-e e o estoque de insumos.',503);if(/no such table: agv23_/i.test(msg))return fail('Execute a migração 016 no D1 (estoque da fábrica de ração).',503);if(/UNIQUE constraint/i.test(msg))return fail('Registro já lançado anteriormente (duplicidade bloqueada).',409);return fail('Operação não concluída. Confira os dados e tente de novo.',500);}
}
