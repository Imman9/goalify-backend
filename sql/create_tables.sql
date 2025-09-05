-- Create news table
CREATE TABLE IF NOT EXISTS news (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    headline VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    image TEXT NOT NULL,
    source VARCHAR(50) NOT NULL CHECK (source IN ('ESPN', 'BBC Sport', 'Goal', 'SkySports', '90min', 'FourFourTwo', '101GreatGoals', 'Admin', 'Sky Sports', 'The Guardian', 'Google News', 'Chelsea', 'Arsenal', 'Manchester United', 'Liverpool', 'Tottenham')),
    category VARCHAR(50) NOT NULL CHECK (category IN ('Latest', 'Transfers', 'Injuries', 'Highlights', 'Champions League', 'Premier League', 'La Liga', 'Serie A', 'Bundesliga')),
    tags TEXT[] DEFAULT '{}',
    original_url TEXT,
    published_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_admin_post BOOLEAN DEFAULT FALSE,
    priority INTEGER DEFAULT 0 CHECK (priority >= 0 AND priority <= 10),
    likes INTEGER DEFAULT 0,
    shares INTEGER DEFAULT 0,
    views INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create tiktok_accounts table
CREATE TABLE IF NOT EXISTS tiktok_accounts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    display_name VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('Club', 'Creator', 'Player', 'Media', 'League')),
    description TEXT,
    followers INTEGER DEFAULT 0,
    is_verified BOOLEAN DEFAULT FALSE,
    profile_image TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0 CHECK (priority >= 0 AND priority <= 10),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_news_published_at ON news(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_category_published_at ON news(category, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_source_published_at ON news(source, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_is_active_published_at ON news(is_active, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_tags ON news USING GIN(tags);

CREATE INDEX IF NOT EXISTS idx_tiktok_accounts_category_priority ON tiktok_accounts(category, priority DESC);
CREATE INDEX IF NOT EXISTS idx_tiktok_accounts_is_active_priority ON tiktok_accounts(is_active, priority DESC);
CREATE INDEX IF NOT EXISTS idx_tiktok_accounts_username ON tiktok_accounts(username);

-- Create full-text search index
CREATE INDEX IF NOT EXISTS idx_news_search ON news USING GIN(to_tsvector('english', headline || ' ' || content));

-- Create function to increment fields
CREATE OR REPLACE FUNCTION increment_field(
    table_name TEXT,
    row_id UUID,
    field_name TEXT,
    increment_by INTEGER DEFAULT 1
)
RETURNS VOID AS $$
BEGIN
    EXECUTE format('UPDATE %I SET %I = %I + $1, updated_at = NOW() WHERE id = $2', 
                   table_name, field_name, field_name)
    USING increment_by, row_id;
END;
$$ LANGUAGE plpgsql;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically update updated_at
CREATE TRIGGER update_news_updated_at 
    BEFORE UPDATE ON news 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tiktok_accounts_updated_at 
    BEFORE UPDATE ON tiktok_accounts 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();
