const express = require('express');
const TikTokAccount = require('../models/supabase/TikTokAccount');
const router = express.Router();

// GET /api/highlights/tiktok-accounts - Get TikTok accounts for highlights
router.get('/tiktok-accounts', async (req, res) => {
  try {
    const { category, limit = 50 } = req.query;
    
    const filters = { isActive: true };
    if (category) {
      filters.category = category;
    }

    const accounts = await TikTokAccount.find(filters, {
      sortBy: 'priority',
      sortOrder: 'desc',
      limit: parseInt(limit)
    });

    // Group accounts by category
    const groupedAccounts = accounts.reduce((acc, account) => {
      if (!acc[account.category]) {
        acc[account.category] = [];
      }
      acc[account.category].push({
        ...account,
        tiktokUrl: `https://www.tiktok.com/@${account.username}`
      });
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        accounts: groupedAccounts,
        total: accounts.length
      }
    });
  } catch (error) {
    console.error('Error fetching TikTok accounts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch TikTok accounts'
    });
  }
});

// GET /api/highlights/featured - Get featured TikTok accounts
router.get('/featured', async (req, res) => {
  try {
    const featuredAccounts = await TikTokAccount.find(
      { 
        isActive: true,
        minPriority: 5
      },
      {
        sortBy: 'priority',
        sortOrder: 'desc',
        limit: 20
      }
    );

    const accountsWithUrls = featuredAccounts.map(account => ({
      ...account,
      tiktokUrl: `https://www.tiktok.com/@${account.username}`,
      embedUrl: `https://www.tiktok.com/embed/@${account.username}`
    }));

    res.json({
      success: true,
      data: accountsWithUrls
    });
  } catch (error) {
    console.error('Error fetching featured accounts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch featured accounts'
    });
  }
});

// GET /api/highlights/categories - Get TikTok account categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await TikTokAccount.getDistinct('category', { isActive: true });
    
    res.json({
      success: true,
      data: categories.sort()
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch categories'
    });
  }
});

// GET /api/highlights/seed - Seed TikTok accounts (development only)
router.get('/seed', async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        error: 'Seeding not allowed in production'
      });
    }

    const tiktokAccounts = [
      // Football Clubs
      { username: 'realmadrid', displayName: 'Real Madrid', category: 'Club', priority: 10, isVerified: true },
      { username: 'fcbarcelona', displayName: 'FC Barcelona', category: 'Club', priority: 10, isVerified: true },
      { username: 'psg', displayName: 'Paris Saint-Germain', category: 'Club', priority: 9, isVerified: true },
      { username: 'manutd', displayName: 'Manchester United', category: 'Club', priority: 9, isVerified: true },
      { username: 'mancity', displayName: 'Manchester City', category: 'Club', priority: 9, isVerified: true },
      { username: 'liverpoolfc', displayName: 'Liverpool FC', category: 'Club', priority: 9, isVerified: true },
      { username: 'chelseafc', displayName: 'Chelsea FC', category: 'Club', priority: 8, isVerified: true },
      { username: 'fcbayern', displayName: 'Bayern Munich', category: 'Club', priority: 8, isVerified: true },
      { username: 'juventus', displayName: 'Juventus', category: 'Club', priority: 8, isVerified: true },
      { username: 'arsenal', displayName: 'Arsenal', category: 'Club', priority: 8, isVerified: true },
      { username: 'bvb', displayName: 'Borussia Dortmund', category: 'Club', priority: 7, isVerified: true },
      { username: 'acmilan', displayName: 'AC Milan', category: 'Club', priority: 7, isVerified: true },
      { username: 'inter', displayName: 'Inter Milan', category: 'Club', priority: 7, isVerified: true },

      // Media & Leagues
      { username: 'nfl', displayName: 'NFL', category: 'Media', priority: 6, isVerified: true },
      { username: 'espnfc', displayName: 'ESPN FC', category: 'Media', priority: 8, isVerified: true },
      { username: 'ftbl', displayName: 'FTBL', category: 'Media', priority: 7, isVerified: true },
      { username: 'sportbible', displayName: 'SPORTbible', category: 'Media', priority: 7, isVerified: true },
      { username: 'brfootball', displayName: 'B/R Football', category: 'Media', priority: 8, isVerified: true },
      { username: 'skysportsfootball', displayName: 'Sky Sports Football', category: 'Media', priority: 7, isVerified: true },
      { username: 'talksport', displayName: 'talkSPORT', category: 'Media', priority: 6, isVerified: true },
      { username: 'premierleague', displayName: 'Premier League', category: 'League', priority: 9, isVerified: true },
      { username: 'championsleague', displayName: 'Champions League', category: 'League', priority: 9, isVerified: true },
      { username: 'fifa', displayName: 'FIFA', category: 'League', priority: 8, isVerified: true },

      // Creators
      { username: 'f2', displayName: 'F2Freestylers', category: 'Creator', priority: 8, isVerified: true },
      { username: '442oons', displayName: '442oons', category: 'Creator', priority: 7, isVerified: false },
      { username: 'angryginge13', displayName: 'Angry Ginge', category: 'Creator', priority: 6, isVerified: false },
      { username: 'yassindxb', displayName: 'Yassin', category: 'Creator', priority: 6, isVerified: false },
      { username: 'spiderwebb_4', displayName: 'Spider Webb', category: 'Creator', priority: 5, isVerified: false },
      { username: 'onl.yfootball', displayName: 'Only Football', category: 'Creator', priority: 5, isVerified: false },
      { username: 'bobsranker', displayName: 'Bobs Ranker', category: 'Creator', priority: 4, isVerified: false },
      { username: 'fulltime234', displayName: 'Full Time', category: 'Creator', priority: 4, isVerified: false },

      // Players
      { username: 'neymarjr', displayName: 'Neymar Jr', category: 'Player', priority: 10, isVerified: true },
      { username: 'ronaldinho', displayName: 'Ronaldinho', category: 'Player', priority: 9, isVerified: true },
      { username: 'sergioramos', displayName: 'Sergio Ramos', category: 'Player', priority: 8, isVerified: true },
      { username: 'marcelotwelve', displayName: 'Marcelo', category: 'Player', priority: 7, isVerified: true }
    ];

    // Clear existing accounts
    await TikTokAccount.deleteMany({ isActive: true });

    // Insert new accounts
    await TikTokAccount.insertMany(tiktokAccounts);

    res.json({
      success: true,
      message: `Seeded ${tiktokAccounts.length} TikTok accounts`,
      data: { count: tiktokAccounts.length }
    });
  } catch (error) {
    console.error('Error seeding TikTok accounts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to seed TikTok accounts'
    });
  }
});

module.exports = router;
