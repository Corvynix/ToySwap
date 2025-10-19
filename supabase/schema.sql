-- ToySwap Database Schema
-- This file contains all tables, indexes, RLS policies, and triggers for the ToySwap platform

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Custom types
CREATE TYPE role_type AS ENUM ('admin', 'moderator', 'premium', 'user');
CREATE TYPE toy_status AS ENUM ('available', 'pending', 'swapped', 'removed');
CREATE TYPE swap_status AS ENUM ('requested', 'accepted', 'rejected', 'completed', 'cancelled');

-- Profiles table (extends auth.users)
CREATE TABLE profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    role role_type DEFAULT 'user' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    country TEXT,
    consent_version TEXT DEFAULT '1.0' NOT NULL,
    metadata JSONB DEFAULT '{}' NOT NULL,
    avatar_url TEXT,
    bio TEXT,
    phone TEXT,
    location JSONB DEFAULT '{}' NOT NULL -- {city, state, country, coordinates}
);

-- Toys table
CREATE TABLE toys (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    owner_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    images JSONB DEFAULT '[]' NOT NULL, -- Array of image URLs
    status toy_status DEFAULT 'available' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    location JSONB DEFAULT '{}' NOT NULL,
    age_range TEXT, -- e.g., "3-5 years"
    condition TEXT, -- e.g., "excellent", "good", "fair"
    brand TEXT,
    tags TEXT[] DEFAULT '{}' NOT NULL,
    is_featured BOOLEAN DEFAULT FALSE NOT NULL,
    premium_until TIMESTAMP WITH TIME ZONE,
    view_count INTEGER DEFAULT 0 NOT NULL,
    like_count INTEGER DEFAULT 0 NOT NULL,
    search_vector tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', COALESCE(title, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(description, '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(category, '')), 'C') ||
        setweight(to_tsvector('english', COALESCE(array_to_string(tags, ' '), '')), 'D')
    ) STORED
);

-- Swaps table
CREATE TABLE swaps (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    from_user UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    to_user UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    toy_id UUID REFERENCES toys(id) ON DELETE CASCADE NOT NULL,
    status swap_status DEFAULT 'requested' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    message TEXT,
    admin_notes TEXT,
    completed_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    cancellation_reason TEXT,
    UNIQUE(from_user, to_user, toy_id)
);

-- Likes table
CREATE TABLE likes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    toy_id UUID REFERENCES toys(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(user_id, toy_id)
);

-- Comments table
CREATE TABLE comments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    toy_id UUID REFERENCES toys(id) ON DELETE CASCADE NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    is_deleted BOOLEAN DEFAULT FALSE NOT NULL,
    parent_id UUID REFERENCES comments(id) ON DELETE CASCADE
);

-- Ads table
CREATE TABLE ads (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    image_url TEXT NOT NULL,
    url TEXT NOT NULL,
    impressions INTEGER DEFAULT 0 NOT NULL,
    clicks INTEGER DEFAULT 0 NOT NULL,
    active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    target_countries TEXT[] DEFAULT '{}' NOT NULL,
    target_categories TEXT[] DEFAULT '{}' NOT NULL,
    budget_daily DECIMAL(10,2),
    spent_daily DECIMAL(10,2) DEFAULT 0 NOT NULL,
    start_date TIMESTAMP WITH TIME ZONE,
    end_date TIMESTAMP WITH TIME ZONE
);

-- Analytics table
CREATE TABLE analytics (
    event_id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    event_type TEXT NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    meta JSONB DEFAULT '{}' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    ip_address INET,
    user_agent TEXT,
    referrer TEXT,
    page_url TEXT
);

-- Rate limiting violations
CREATE TABLE rate_limit_violations (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    ip INET NOT NULL,
    endpoint TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    blocked_until TIMESTAMP WITH TIME ZONE
);

-- Admin audit log
CREATE TABLE admin_audit (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    admin_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id UUID,
    details JSONB DEFAULT '{}' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Impact counter (for landing page)
CREATE TABLE impact_counter (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    metric_name TEXT UNIQUE NOT NULL,
    count_value BIGINT DEFAULT 0 NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Push notification subscriptions
CREATE TABLE push_subscriptions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    endpoint TEXT NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(user_id, endpoint)
);

-- Indexes for performance
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_last_active ON profiles(last_active);

CREATE INDEX idx_toys_owner_id ON toys(owner_id);
CREATE INDEX idx_toys_status ON toys(status);
CREATE INDEX idx_toys_category ON toys(category);
CREATE INDEX idx_toys_created_at ON toys(created_at DESC);
CREATE INDEX idx_toys_location ON toys USING GIN(location);
CREATE INDEX idx_toys_search_vector ON toys USING GIN(search_vector);
CREATE INDEX idx_toys_featured ON toys(is_featured) WHERE is_featured = TRUE;
CREATE INDEX idx_toys_premium ON toys(premium_until) WHERE premium_until > NOW();

CREATE INDEX idx_swaps_from_user ON swaps(from_user);
CREATE INDEX idx_swaps_to_user ON swaps(to_user);
CREATE INDEX idx_swaps_toy_id ON swaps(toy_id);
CREATE INDEX idx_swaps_status ON swaps(status);
CREATE INDEX idx_swaps_created_at ON swaps(created_at DESC);

CREATE INDEX idx_likes_user_id ON likes(user_id);
CREATE INDEX idx_likes_toy_id ON likes(toy_id);
CREATE INDEX idx_likes_created_at ON likes(created_at DESC);

CREATE INDEX idx_comments_toy_id ON comments(toy_id);
CREATE INDEX idx_comments_user_id ON comments(user_id);
CREATE INDEX idx_comments_created_at ON comments(created_at DESC);
CREATE INDEX idx_comments_parent_id ON comments(parent_id);

CREATE INDEX idx_ads_active ON ads(active) WHERE active = TRUE;
CREATE INDEX idx_ads_created_at ON ads(created_at DESC);

CREATE INDEX idx_analytics_event_type ON analytics(event_type);
CREATE INDEX idx_analytics_user_id ON analytics(user_id);
CREATE INDEX idx_analytics_created_at ON analytics(created_at DESC);
CREATE INDEX idx_analytics_ip ON analytics(ip_address);

CREATE INDEX idx_rate_violations_ip ON rate_limit_violations(ip);
CREATE INDEX idx_rate_violations_user_id ON rate_limit_violations(user_id);
CREATE INDEX idx_rate_violations_created_at ON rate_limit_violations(created_at DESC);

CREATE INDEX idx_admin_audit_admin_id ON admin_audit(admin_id);
CREATE INDEX idx_admin_audit_target ON admin_audit(target_type, target_id);
CREATE INDEX idx_admin_audit_created_at ON admin_audit(created_at DESC);

CREATE INDEX idx_push_subscriptions_user_id ON push_subscriptions(user_id);

-- Functions and triggers

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_toys_updated_at BEFORE UPDATE ON toys FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_swaps_updated_at BEFORE UPDATE ON swaps FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ads_updated_at BEFORE UPDATE ON ads FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, display_name)
    VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update toy like count
CREATE OR REPLACE FUNCTION update_toy_like_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE toys SET like_count = like_count + 1 WHERE id = NEW.toy_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE toys SET like_count = like_count - 1 WHERE id = OLD.toy_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update like count
CREATE TRIGGER update_toy_like_count_trigger
    AFTER INSERT OR DELETE ON likes
    FOR EACH ROW EXECUTE FUNCTION update_toy_like_count();

-- Function to log analytics events
CREATE OR REPLACE FUNCTION log_analytics_event(event_type TEXT, user_id UUID DEFAULT NULL, meta JSONB DEFAULT '{}')
RETURNS UUID AS $$
DECLARE
    event_id UUID;
BEGIN
    INSERT INTO analytics (event_type, user_id, meta)
    VALUES (event_type, user_id, meta)
    RETURNING analytics.event_id INTO event_id;
    RETURN event_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update impact counter
CREATE OR REPLACE FUNCTION update_impact_counter(metric_name TEXT, increment_by BIGINT DEFAULT 1)
RETURNS VOID AS $$
BEGIN
    INSERT INTO impact_counter (metric_name, count_value)
    VALUES (metric_name, increment_by)
    ON CONFLICT (metric_name)
    DO UPDATE SET 
        count_value = impact_counter.count_value + increment_by,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update impact counter on toy creation
CREATE OR REPLACE FUNCTION trigger_update_impact_counter()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM update_impact_counter('toys_saved', 1);
        PERFORM log_analytics_event('toy_created', NEW.owner_id, jsonb_build_object('toy_id', NEW.id, 'category', NEW.category));
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_impact_on_toy_created
    AFTER INSERT ON toys
    FOR EACH ROW EXECUTE FUNCTION trigger_update_impact_counter();

-- RLS Policies

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE toys ENABLE ROW LEVEL SECURITY;
ALTER TABLE swaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can update any profile" ON profiles FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'moderator'))
);

-- Toys policies
CREATE POLICY "Anyone can view available toys" ON toys FOR SELECT USING (status = 'available');
CREATE POLICY "Users can view own toys" ON toys FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert own toys" ON toys FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can update own toys" ON toys FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Admins can manage all toys" ON toys FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'moderator'))
);

-- Swaps policies
CREATE POLICY "Users can view own swaps" ON swaps FOR SELECT USING (
    auth.uid() = from_user OR auth.uid() = to_user
);
CREATE POLICY "Users can create swaps" ON swaps FOR INSERT WITH CHECK (auth.uid() = from_user);
CREATE POLICY "Users can update own swaps" ON swaps FOR UPDATE USING (
    auth.uid() = from_user OR auth.uid() = to_user
);
CREATE POLICY "Admins can manage all swaps" ON swaps FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'moderator'))
);

-- Likes policies
CREATE POLICY "Users can view all likes" ON likes FOR SELECT USING (true);
CREATE POLICY "Users can manage own likes" ON likes FOR ALL USING (auth.uid() = user_id);

-- Comments policies
CREATE POLICY "Anyone can view comments" ON comments FOR SELECT USING (NOT is_deleted);
CREATE POLICY "Users can insert comments" ON comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own comments" ON comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all comments" ON comments FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'moderator'))
);

-- Analytics policies (admin only)
CREATE POLICY "Admins can view analytics" ON analytics FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'moderator'))
);
CREATE POLICY "System can insert analytics" ON analytics FOR INSERT WITH CHECK (true);

-- Push subscriptions policies
CREATE POLICY "Users can manage own subscriptions" ON push_subscriptions FOR ALL USING (auth.uid() = user_id);

-- Seed data
INSERT INTO impact_counter (metric_name, count_value) VALUES ('toys_saved', 0);

-- Sample users (these will be created when auth.users are inserted)
-- Note: In production, use the seed_admin.js script to create the first admin

-- Sample toys (will be inserted after users are created)
INSERT INTO toys (owner_id, title, description, category, images, location, age_range, condition, brand, tags) VALUES
-- These will be updated with actual user IDs after users are created
(gen_random_uuid(), 'Wooden Building Blocks Set', 'Classic wooden building blocks in various shapes and colors. Perfect for creative play and learning.', 'Building & Construction', '["https://example.com/block1.jpg", "https://example.com/block2.jpg"]', '{"city": "New York", "state": "NY", "country": "US"}', '2-6 years', 'excellent', 'Melissa & Doug', ARRAY['wooden', 'blocks', 'educational']),
(gen_random_uuid(), 'Remote Control Car', 'Fast remote control car with LED lights. Great condition, includes controller and charging cable.', 'Vehicles & Transportation', '["https://example.com/car1.jpg"]', '{"city": "Los Angeles", "state": "CA", "country": "US"}', '5-12 years', 'good', 'Hot Wheels', ARRAY['remote control', 'car', 'battery']),
(gen_random_uuid(), 'Art Supplies Kit', 'Complete art set with crayons, markers, colored pencils, and sketchbook. Barely used.', 'Arts & Crafts', '["https://example.com/art1.jpg", "https://example.com/art2.jpg"]', '{"city": "Chicago", "state": "IL", "country": "US"}', '4-10 years', 'excellent', 'Crayola', ARRAY['art', 'crayons', 'creative']),
(gen_random_uuid(), 'Puzzle Game Collection', 'Set of 5 jigsaw puzzles ranging from 50-200 pieces. All pieces included.', 'Puzzles & Games', '["https://example.com/puzzle1.jpg"]', '{"city": "Houston", "state": "TX", "country": "US"}', '3-8 years', 'good', 'Ravensburger', ARRAY['puzzle', 'jigsaw', 'educational']),
(gen_random_uuid(), 'Musical Instruments Set', 'Mini keyboard, tambourine, and maracas. Perfect for introducing music to kids.', 'Musical Toys', '["https://example.com/music1.jpg"]', '{"city": "Phoenix", "state": "AZ", "country": "US"}', '2-6 years', 'excellent', 'Fisher-Price', ARRAY['music', 'instruments', 'sound']),
(gen_random_uuid(), 'Science Experiment Kit', 'Chemistry set with safe experiments for kids. Includes goggles and instruction manual.', 'Science & Learning', '["https://example.com/science1.jpg"]', '{"city": "Philadelphia", "state": "PA", "country": "US"}', '6-12 years', 'excellent', 'National Geographic', ARRAY['science', 'experiment', 'learning']),
(gen_random_uuid(), 'Dollhouse with Furniture', 'Three-story dollhouse with furniture and accessories. Some wear but still very playable.', 'Dolls & Accessories', '["https://example.com/dollhouse1.jpg"]', '{"city": "San Antonio", "state": "TX", "country": "US"}', '3-8 years', 'fair', 'KidKraft', ARRAY['dollhouse', 'furniture', 'pretend play']),
(gen_random_uuid(), 'Outdoor Sports Set', 'Soccer ball, basketball, and jump rope. Great for active play.', 'Sports & Outdoor', '["https://example.com/sports1.jpg"]', '{"city": "San Diego", "state": "CA", "country": "US"}', '4-12 years', 'good', 'Wilson', ARRAY['sports', 'outdoor', 'active']),
(gen_random_uuid(), 'Board Game Collection', 'Monopoly, Scrabble, and Uno. All games complete with instructions.', 'Board Games', '["https://example.com/board1.jpg"]', '{"city": "Dallas", "state": "TX", "country": "US"}', '6+ years', 'excellent', 'Hasbro', ARRAY['board games', 'family', 'strategy']),
(gen_random_uuid(), 'LEGO Creator Set', 'LEGO Creator 3-in-1 building set. Can build a house, car, or boat.', 'Building & Construction', '["https://example.com/lego1.jpg"]', '{"city": "San Jose", "state": "CA", "country": "US"}', '6-12 years', 'excellent', 'LEGO', ARRAY['lego', 'building', 'creative']);

-- Sample ads
INSERT INTO ads (title, image_url, url, target_countries, target_categories) VALUES
('Educational Toys Sale', 'https://example.com/ad1.jpg', 'https://ko-fi.com/s/educational-toys', ARRAY['US', 'CA'], ARRAY['Building & Construction', 'Science & Learning']),
('Art Supplies Discount', 'https://example.com/ad2.jpg', 'https://ko-fi.com/s/art-supplies', ARRAY['US'], ARRAY['Arts & Crafts']);

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;
