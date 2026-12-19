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
