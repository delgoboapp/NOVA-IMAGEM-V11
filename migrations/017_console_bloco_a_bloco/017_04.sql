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
