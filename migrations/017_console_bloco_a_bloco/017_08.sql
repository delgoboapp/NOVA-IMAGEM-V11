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
