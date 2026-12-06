-- =============================================================================
-- FOODIE NEPAL: MY NEPALI FOOD PASSPORT - POSTGRESQL / SUPABASE MIGRATION
-- Preserves all existing tables and adds the 8 normalized passport tables
-- with Foreign Keys, Unique Deduplication Constraints, Indexes, and RLS.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.customer_passports (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_avatar TEXT,
  passport_number TEXT NOT NULL UNIQUE,
  total_dishes_tried INTEGER NOT NULL DEFAULT 0,
  total_stamps_collected INTEGER NOT NULL DEFAULT 0,
  unique_dishes_count INTEGER NOT NULL DEFAULT 0,
  completion_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  animations_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  voice_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.passport_stamps (
  id TEXT PRIMARY KEY,
  menu_item_id TEXT NOT NULL UNIQUE,
  restaurant_id TEXT NOT NULL,
  restaurant_name TEXT NOT NULL,
  dish_name TEXT NOT NULL,
  dish_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  dish_description TEXT,
  dish_image TEXT,
  category_key TEXT NOT NULL,
  category_name TEXT NOT NULL,
  stamp_code TEXT NOT NULL UNIQUE,
  stamp_title TEXT NOT NULL,
  stamp_subtitle TEXT,
  stamp_description TEXT,
  stamp_style TEXT NOT NULL DEFAULT 'circular',
  ink_color TEXT NOT NULL DEFAULT '#8B1A1A',
  allow_repeat_collection BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.customer_collected_stamps (
  id TEXT PRIMARY KEY,
  passport_id TEXT NOT NULL REFERENCES public.customer_passports(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL,
  stamp_id TEXT NOT NULL REFERENCES public.passport_stamps(id) ON DELETE RESTRICT,
  menu_item_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  restaurant_id TEXT NOT NULL,
  dish_name TEXT NOT NULL,
  stamp_title TEXT NOT NULL,
  category_key TEXT NOT NULL,
  collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  collection_count INTEGER NOT NULL DEFAULT 1,
  awarded_by TEXT NOT NULL DEFAULT 'system',
  animation_seen BOOLEAN NOT NULL DEFAULT FALSE,
  is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
  revoke_reason TEXT,
  CONSTRAINT uq_order_item_stamp UNIQUE (order_id, menu_item_id, stamp_id)
);

CREATE TABLE IF NOT EXISTS public.passport_achievements (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  rule_type TEXT NOT NULL,
  target_category_key TEXT,
  threshold INTEGER NOT NULL DEFAULT 1,
  badge_icon TEXT NOT NULL DEFAULT 'award',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.customer_achievements (
  id TEXT PRIMARY KEY,
  passport_id TEXT NOT NULL REFERENCES public.customer_passports(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL,
  achievement_id TEXT NOT NULL REFERENCES public.passport_achievements(id) ON DELETE RESTRICT,
  achievement_code TEXT NOT NULL,
  title TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  trigger_order_id TEXT,
  CONSTRAINT uq_customer_achievement UNIQUE (customer_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS public.passport_rewards (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  required_unique_dishes INTEGER NOT NULL DEFAULT 5,
  required_stamps INTEGER DEFAULT 0,
  required_achievement_code TEXT,
  reward_type TEXT NOT NULL DEFAULT 'custom',
  admin_notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  requires_admin_approval BOOLEAN NOT NULL DEFAULT TRUE,
  max_redemptions_per_customer INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.customer_reward_redemptions (
  id TEXT PRIMARY KEY,
  passport_id TEXT NOT NULL REFERENCES public.customer_passports(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL,
  reward_id TEXT NOT NULL REFERENCES public.passport_rewards(id) ON DELETE RESTRICT,
  reward_title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_approval',
  redemption_code TEXT NOT NULL UNIQUE,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by TEXT,
  admin_notes TEXT
);

CREATE TABLE IF NOT EXISTS public.passport_stamp_transactions (
  id TEXT PRIMARY KEY,
  passport_id TEXT NOT NULL REFERENCES public.customer_passports(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL,
  stamp_id TEXT NOT NULL,
  stamp_title TEXT,
  menu_item_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  action TEXT NOT NULL,
  quantity_delta INTEGER NOT NULL DEFAULT 1,
  reason TEXT NOT NULL,
  actor_type TEXT NOT NULL DEFAULT 'system',
  actor_id TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast passport dashboard, leaderboard & audit lookups
CREATE INDEX IF NOT EXISTS idx_customer_passports_customer_id ON public.customer_passports(customer_id);
CREATE INDEX IF NOT EXISTS idx_collected_stamps_customer_id ON public.customer_collected_stamps(customer_id);
CREATE INDEX IF NOT EXISTS idx_collected_stamps_order_id ON public.customer_collected_stamps(order_id);
CREATE INDEX IF NOT EXISTS idx_customer_achievements_customer_id ON public.customer_achievements(customer_id);
CREATE INDEX IF NOT EXISTS idx_reward_redemptions_customer_id ON public.customer_reward_redemptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_stamp_transactions_customer_id ON public.passport_stamp_transactions(customer_id);

-- Row-Level Security (Strict Customer Privacy)
ALTER TABLE public.customer_passports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_collected_stamps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_reward_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passport_stamp_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customer can view own passport" ON public.customer_passports
  FOR SELECT USING (auth.uid()::text = customer_id);

CREATE POLICY "Customer can view own collected stamps" ON public.customer_collected_stamps
  FOR SELECT USING (auth.uid()::text = customer_id);

CREATE POLICY "Customer can view own achievements" ON public.customer_achievements
  FOR SELECT USING (auth.uid()::text = customer_id);

CREATE POLICY "Customer can view own redemptions" ON public.customer_reward_redemptions
  FOR SELECT USING (auth.uid()::text = customer_id);

CREATE POLICY "Customer can view own stamp transactions" ON public.passport_stamp_transactions
  FOR SELECT USING (auth.uid()::text = customer_id);
