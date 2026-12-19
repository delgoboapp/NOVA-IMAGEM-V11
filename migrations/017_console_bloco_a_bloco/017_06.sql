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
