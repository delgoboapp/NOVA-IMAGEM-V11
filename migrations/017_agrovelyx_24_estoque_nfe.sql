-- AGROVELYX 2.4 - ENTRADA DE NF-e (XML) E ESTOQUE DE INSUMOS
-- Migracao ADITIVA e idempotente (CREATE ... IF NOT EXISTS).
-- NAO apaga, NAO altera tabelas existentes. Execute depois da 016.
-- A importacao do S4 (planilhas) NAO precisa desta migracao: usa erp_records.

CREATE TABLE IF NOT EXISTS agv24_invoices (
 id TEXT PRIMARY KEY,
 organization_id TEXT NOT NULL REFERENCES organizations(id),
 farm_id TEXT NOT NULL REFERENCES farms(id),
 access_key TEXT NOT NULL,
 number TEXT,
 series TEXT,
 issue_date TEXT,
 supplier_name TEXT,
 supplier_doc TEXT,
 total_value REAL NOT NULL DEFAULT 0,
 items_count INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'IMPORTANDO' CHECK(status IN ('IMPORTANDO','CONCLUIDA')),
 xml_text TEXT,
 imported_by TEXT NOT NULL REFERENCES app_users(id),
 imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(farm_id,access_key)
);

CREATE TABLE IF NOT EXISTS agv24_invoice_items (
 id TEXT PRIMARY KEY,
 invoice_id TEXT NOT NULL REFERENCES agv24_invoices(id),
 farm_id TEXT NOT NULL REFERENCES farms(id),
 item_number INTEGER NOT NULL,
 product_code TEXT,
 description TEXT NOT NULL,
 ncm TEXT,
 cfop TEXT,
 unit TEXT,
 quantity REAL NOT NULL DEFAULT 0,
 unit_value REAL NOT NULL DEFAULT 0,
 total_value REAL NOT NULL DEFAULT 0,
 category TEXT NOT NULL,
 destination TEXT NOT NULL CHECK(destination IN ('INGREDIENTE','INSUMO','IGNORAR')),
 target_name TEXT,
 factor REAL NOT NULL DEFAULT 1,
 base_qty REAL NOT NULL DEFAULT 0,
 base_unit TEXT,
 batch TEXT,
 expiry TEXT,
 UNIQUE(invoice_id,item_number)
);

CREATE TABLE IF NOT EXISTS agv24_supply_items (
 id TEXT PRIMARY KEY,
 organization_id TEXT NOT NULL REFERENCES organizations(id),
 farm_id TEXT NOT NULL REFERENCES farms(id),
 name TEXT NOT NULL,
 normalized_name TEXT NOT NULL,
 category TEXT NOT NULL,
 stock_area TEXT NOT NULL,
 base_unit TEXT NOT NULL,
 min_qty REAL NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(farm_id,normalized_name,base_unit)
);

CREATE TABLE IF NOT EXISTS agv24_supply_lots (
 id TEXT PRIMARY KEY,
 organization_id TEXT NOT NULL REFERENCES organizations(id),
 farm_id TEXT NOT NULL REFERENCES farms(id),
 item_id TEXT NOT NULL REFERENCES agv24_supply_items(id),
 invoice_id TEXT,
 invoice_item_id TEXT,
 batch TEXT,
 expiry TEXT,
 received_qty REAL NOT NULL CHECK(received_qty > 0),
 remaining_qty REAL NOT NULL CHECK(remaining_qty >= 0),
 unit_cost REAL NOT NULL DEFAULT 0 CHECK(unit_cost >= 0),
 received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(farm_id,invoice_item_id)
);
CREATE INDEX IF NOT EXISTS agv24_supply_lots_item ON agv24_supply_lots(farm_id,item_id,expiry);

CREATE TABLE IF NOT EXISTS agv24_supply_ledger (
 id TEXT PRIMARY KEY,
 organization_id TEXT NOT NULL REFERENCES organizations(id),
 farm_id TEXT NOT NULL REFERENCES farms(id),
 item_id TEXT NOT NULL REFERENCES agv24_supply_items(id),
 lot_id TEXT REFERENCES agv24_supply_lots(id),
 source_type TEXT NOT NULL,
 source_id TEXT NOT NULL,
 delta REAL NOT NULL CHECK(delta != 0),
 reason TEXT,
 destination TEXT,
 actor_user_id TEXT NOT NULL REFERENCES app_users(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(farm_id,source_type,source_id,lot_id)
);
CREATE INDEX IF NOT EXISTS agv24_supply_ledger_item ON agv24_supply_ledger(farm_id,item_id,created_at);

CREATE TABLE IF NOT EXISTS agv24_product_map (
 farm_id TEXT NOT NULL REFERENCES farms(id),
 supplier_doc TEXT NOT NULL,
 product_code TEXT NOT NULL,
 category TEXT NOT NULL,
 destination TEXT NOT NULL,
 target_name TEXT NOT NULL,
 factor REAL NOT NULL DEFAULT 1,
 base_unit TEXT NOT NULL,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(farm_id,supplier_doc,product_code)
);
