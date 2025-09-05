const express = require('express');
const News = require('../models/supabase/News');
const router = express.Router();

// GET /api/news - Get paginated news feed
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      source,
      search,
      sortBy = 'published_at',
      sortOrder = 'desc'
    } = req.query;

    const filters = { isActive: true };

    // Filter by category
    if (category && category !== 'Latest') {
      filters.category = category;
    }

    // Filter by source
    if (source) {
      filters.source = source;
    }

    // Search functionality
    if (search) {
      filters.search = search;
    }

    const options = {
      sortBy,
      sortOrder,
      limit: Math.min(parseInt(limit), 50), // Cap limit to prevent large queries
      offset: (parseInt(page) - 1) * Math.min(parseInt(limit), 50)
    };

    // Use timeout wrapper for database queries
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Database query timeout')), 5000)
    );

    const [news, total] = await Promise.race([
      Promise.all([
        News.find(filters, options),
        News.count(filters)
      ]),
      timeoutPromise
    ]);


    res.json({
      success: true,
      data: {
        news,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          totalItems: total,
          itemsPerPage: parseInt(limit),
          hasNextPage: (parseInt(page) - 1) * parseInt(limit) + parseInt(limit) < total,
          hasPrevPage: parseInt(page) > 1
        }
      }
    });
  } catch (error) {
    console.error('❌ Error fetching news:', error.message);
    
    res.status(500).json({
      success: true,
      data: {
        news: [],
        pagination: {
          currentPage: 1,
          totalPages: 0,
          totalItems: 0,
          itemsPerPage: parseInt(req.query.limit || 20),
          hasNextPage: false,
          hasPrevPage: false
        }
      }
    });
  }
});

// GET /api/news/trending - Get trending news
router.get('/trending', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const trending = await News.find(
      { isActive: true },
      {
        sortBy: 'priority',
        sortOrder: 'desc',
        limit: parseInt(limit)
      }
    );

    res.json({
      success: true,
      data: trending
    });
  } catch (error) {
    console.error('Error fetching trending news:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trending news'
    });
  }
});

// GET /api/news/categories - Get available categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await News.getDistinct('category', { isActive: true });
    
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

// GET /api/news/sources - Get available sources
router.get('/sources', async (req, res) => {
  try {
    const sources = await News.getDistinct('source', { isActive: true });
    
    res.json({
      success: true,
      data: sources.sort()
    });
  } catch (error) {
    console.error('Error fetching sources:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch sources'
    });
  }
});

// GET /api/news/:id - Get single news article
router.get('/:id', async (req, res) => {
  try {
    const news = await News.findById(req.params.id);
    
    if (!news || !news.is_active) {
      return res.status(404).json({
        success: false,
        error: 'News article not found'
      });
    }

    // Increment views
    await News.incrementField(req.params.id, 'views', 1);

    res.json({
      success: true,
      data: news
    });
  } catch (error) {
    console.error('Error fetching news article:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch news article'
    });
  }
});

// POST /api/news/:id/like - Like/unlike a news article
router.post('/:id/like', async (req, res) => {
  try {
    const { action = 'like' } = req.body; // 'like' or 'unlike'
    
    const increment = action === 'like' ? 1 : -1;
    await News.incrementField(req.params.id, 'likes', increment);
    
    const news = await News.findById(req.params.id);

    if (!news) {
      return res.status(404).json({
        success: false,
        error: 'News article not found'
      });
    }

    res.json({
      success: true,
      data: {
        likes: news.likes,
        action
      }
    });
  } catch (error) {
    console.error('Error updating likes:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update likes'
    });
  }
});

// POST /api/news/:id/share - Increment share count
router.post('/:id/share', async (req, res) => {
  try {
    await News.incrementField(req.params.id, 'shares', 1);
    const news = await News.findById(req.params.id);

    if (!news) {
      return res.status(404).json({
        success: false,
        error: 'News article not found'
      });
    }

    res.json({
      success: true,
      data: {
        shares: news.shares
      }
    });
  } catch (error) {
    console.error('Error updating shares:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update shares'
    });
  }
});

module.exports = router;
