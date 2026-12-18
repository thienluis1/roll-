-- Self-trained offline visual prototype storage for local AI Food Verification

CREATE TABLE IF NOT EXISTS ai_food_prototypes (
  key TEXT PRIMARY KEY,
  dish_name TEXT NOT NULL,
  food_group TEXT NOT NULL,
  sample_count INTEGER NOT NULL DEFAULT 1,
  feature_vec_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
