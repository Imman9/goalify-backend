# Goalify Backend API

Modern football news backend with RSS feeds, admin uploads, live scores, and TikTok highlights integration.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev

# Start production server
npm start
```

## 📊 API Endpoints

### News
- `GET /api/news` - Get paginated news feed
- `GET /api/news/trending` - Get trending news
- `GET /api/news/categories` - Get available categories
- `GET /api/news/:id` - Get single news article
- `POST /api/news/:id/like` - Like/unlike article
- `POST /api/news/:id/share` - Increment share count

### Admin
- `POST /api/admin/news` - Create admin news post
- `GET /api/admin/news` - Get admin news posts
- `PUT /api/admin/news/:id` - Update admin news post
- `DELETE /api/admin/news/:id` - Delete admin news post
- `POST /api/admin/tiktok-accounts` - Add TikTok account
- `GET /api/admin/stats` - Get dashboard stats

### Scores
- `GET /api/scores/live` - Get live scores
- `GET /api/scores/fixtures` - Get upcoming fixtures
- `GET /api/scores/results` - Get recent results
- `GET /api/scores/leagues` - Get available leagues

### Highlights
- `GET /api/highlights/tiktok-accounts` - Get TikTok accounts
- `GET /api/highlights/featured` - Get featured accounts
- `GET /api/highlights/categories` - Get account categories
- `POST /api/highlights/seed` - Seed TikTok accounts (dev only)

## 🔧 Environment Variables

Required environment variables in `.env`:

```env
# Database
SUPABASE_URL=your_supabase_url_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Server
PORT=3002
NODE_ENV=production

# JWT
JWT_SECRET=your_super_secret_jwt_key_here

# Cloudinary (for image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Football APIs
FOOTBALL_DATA_API_KEY=your_api_key
API_FOOTBALL_KEY=your_api_key
SPORTSMONK_TOKEN_1=your_token
SPORTSMONK_BEARER=your_bearer_token

# RSS Feeds
ESPN_SOCCER_RSS=https://www.espn.com/espn/rss/soccer/news
GOALS_RSS=https://www.101greatgoals.com/feed/
NINETY_MIN_RSS=https://www.90min.com/posts.rss
FOURFOURTWO_RSS=https://www.fourfourtwo.com/feeds.xml
```

## 📰 RSS Feeds

Automatically fetches from:
- ESPN Soccer News
- 101 Great Goals
- 90min
- FourFourTwo

Updates every 30 minutes with automatic categorization and image extraction.

## 🎥 TikTok Integration

Pre-configured with 30+ football TikTok accounts including:
- **Clubs**: Real Madrid, Barcelona, Manchester United, etc.
- **Media**: ESPN FC, B/R Football, Sky Sports
- **Players**: Neymar Jr, Ronaldinho, Sergio Ramos
- **Creators**: F2Freestylers, 442oons, Angry Ginge

## 🧹 Auto-Cleanup Features

- **Admin Post Cleanup**: Automatically deletes admin posts after 2 days
- **Scheduled Jobs**: Runs daily at 2:00 AM UTC
- **Manual Cleanup**: API endpoint for immediate cleanup
- **Statistics**: Monitor cleanup operations via `/api/admin/cleanup/stats`

## 🚀 Deployment to Render

1. **Push to GitHub**: Ensure your code is in a GitHub repository
2. **Connect to Render**: Link your GitHub repo to Render
3. **Environment Variables**: Set the following in Render dashboard:
   - `SUPABASE_URL` - Your Supabase project URL
   - `SUPABASE_ANON_KEY` - Your Supabase anon key
   - `JWT_SECRET` - Random secure string
   - `CLOUDINARY_*` - Your Cloudinary credentials (optional)
4. **Deploy**: Render will automatically build and deploy

## 📱 Frontend Integration

Perfect companion for the Goalify React Native app. CORS configured for Expo development.

## 🛡️ Security Features

- Rate limiting (100 requests per 15 minutes)
- Helmet.js security headers
- Input validation and sanitization
- File upload restrictions
- Environment-based configuration
- Admin authentication with secure tokens
