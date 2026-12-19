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
