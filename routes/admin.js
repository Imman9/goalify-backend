const express = require('express');
const { supabase } = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const cleanupService = require('../services/cleanupService');
const router = express.Router();
const TikTokAccount = require('../models/supabase/TikTokAccount');
const News = require('../models/News');
const { adminAuth } = require('../middleware/auth');

// Protect all admin routes
router.use(adminAuth);

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// POST /api/admin/news - Create admin news post
router.post('/news', upload.single('image'), async (req, res) => {
  try {
    const {
      headline,
      content,
      category = 'Latest',
      tags,
      priority = 5,
      originalUrl,
      excerpt
    } = req.body;

    if (!headline || !content) {
      return res.status(400).json({
        success: false,
        error: 'Headline and content are required'
      });
    }

    let imageUrl = '';

    // Upload image to Cloudinary if provided
    if (req.file) {
      try {
        // Use a default placeholder image if Cloudinary is not configured
        if (process.env.CLOUDINARY_API_KEY === 'demo') {
          imageUrl = 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80';
        } else {
          const result = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream(
              {
                resource_type: 'image',
                folder: 'goalify/news',
              transformation: [
                { width: 800, height: 500, crop: 'fill' },
                { quality: 'auto' }
              ]
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          ).end(req.file.buffer);
        });
        
        imageUrl = result.secure_url;
        }
      } catch (uploadError) {
        console.error('Cloudinary upload error:', uploadError);
        return res.status(500).json({
          success: false,
          error: 'Failed to upload image'
        });
      }
    } else {
      // Use placeholder if no image provided
      imageUrl = `https://via.placeholder.com/800x500/3b82f6/ffffff?text=${encodeURIComponent('Admin Post')}`;
    }

    const newsArticle = await News.create({
      headline: headline.substring(0, 200),
      content: excerpt || content,
      image: imageUrl,
      source: 'Admin',
      category,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      originalUrl: originalUrl || null,
      publishedAt: new Date(),
      isAdminPost: true,
      priority: parseInt(priority) || 5
    });

    res.status(201).json({
      success: true,
      data: newsArticle,
      message: 'Admin news post created successfully'
    });
  } catch (error) {
    console.error('Error creating admin news:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create admin news post'
    });
  }
});

// GET /api/admin/news - Get admin news posts
router.get('/news', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Use Supabase query with proper pagination
    const adminNews = await News.find(
      { isAdminPost: true },
      {
        sortBy: 'published_at',
        sortOrder: 'desc',
        offset: skip,
        limit: parseInt(limit)
      }
    );
    
    const total = await News.count({ isAdminPost: true });

    res.json({
      success: true,
      data: {
        news: adminNews || [],
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil((total || 0) / parseInt(limit)),
          totalItems: total || 0,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('❌ Error fetching admin news:', error.message);
    res.json({
      success: true,
      data: {
        news: [],
        pagination: {
          currentPage: 1,
          totalPages: 0,
          totalItems: 0,
          itemsPerPage: parseInt(req.query.limit || 20)
        }
      }
    });
  }
});

// PUT /api/admin/news/:id - Update admin news post
router.put('/news/:id', upload.single('image'), async (req, res) => {
  try {
    const {
      headline,
      content,
      category,
      tags,
      priority,
      isActive
    } = req.body;

    const existingNews = await News.findById(req.params.id);
    
    if (!existingNews || !existingNews.is_admin_post) {
      return res.status(404).json({
        success: false,
        error: 'Admin news post not found'
      });
    }

    const updateData = {};
    
    if (headline) updateData.headline = headline.substring(0, 200);
    if (content) updateData.content = content;
    if (category) updateData.category = category;
    if (tags) updateData.tags = tags.split(',').map(tag => tag.trim());
    if (priority !== undefined) updateData.priority = parseInt(priority);
    if (isActive !== undefined) {
      updateData.is_active = typeof isActive === 'boolean' ? isActive : isActive === 'true';
    }

    // Handle image update
    if (req.file) {
      try {
        const result = await new Promise((resolve, reject) => {
          cloudinary.uploader.upload_stream(
            {
              resource_type: 'image',
              folder: 'goalify/news',
              transformation: [
                { width: 800, height: 500, crop: 'fill' },
                { quality: 'auto' }
              ]
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          ).end(req.file.buffer);
        });
        
        updateData.image = result.secure_url;
      } catch (uploadError) {
        console.error('Cloudinary upload error:', uploadError);
        return res.status(500).json({
          success: false,
          error: 'Failed to upload image'
        });
      }
    }

    const updatedNews = await News.update(req.params.id, updateData);

    res.json({
      success: true,
      data: updatedNews,
      message: 'Admin news post updated successfully'
    });
  } catch (error) {
    console.error('Error updating admin news:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update admin news post'
    });
  }
});

// DELETE /api/admin/news/:id - Delete admin news post
router.delete('/news/:id', async (req, res) => {
  try {
    const existingNews = await News.findById(req.params.id);
    
    if (!existingNews || !existingNews.is_admin_post) {
      return res.status(404).json({
        success: false,
        error: 'Admin news post not found'
      });
    }
    
    const deletedNews = await News.delete(req.params.id);

    if (!deletedNews) {
      return res.status(404).json({
        success: false,
        error: 'Admin news post not found'
      });
    }

    res.json({
      success: true,
      message: 'Admin news post deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting admin news:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete admin news post'
    });
  }
});

// POST /api/admin/update-rss - Manually trigger RSS update
router.post('/update-rss', async (req, res) => {
  try {
    const rssService = require('../services/rssService');
    await rssService.updateAllFeeds();
    res.json({
      success: true,
      message: 'RSS feeds updated successfully'
    });
  } catch (error) {
    console.error('Error updating RSS feeds:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update RSS feeds'
    });
  }
});

// POST /api/admin/tiktok-accounts - Add TikTok account
router.post('/tiktok-accounts', async (req, res) => {
  try {
    const {
      username,
      displayName,
      category,
      description,
      followers,
      isVerified,
      profileImage,
      priority
    } = req.body;

    if (!username || !displayName || !category) {
      return res.status(400).json({
        success: false,
        error: 'Username, display name, and category are required'
      });
    }

    const tiktokAccount = await TikTokAccount.create({
      username: username.replace('@', ''),
      displayName,
      category,
      description,
      followers: parseInt(followers) || 0,
      isVerified: isVerified === 'true',
      profileImage,
      priority: parseInt(priority) || 0
    });

    res.status(201).json({
      success: true,
      data: tiktokAccount,
      message: 'TikTok account added successfully'
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'TikTok account already exists'
      });
    }
    
    console.error('Error adding TikTok account:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add TikTok account'
    });
  }
});

// GET /api/admin/stats - Get admin dashboard stats
router.get('/stats', async (req, res) => {
  try {
    const [
      stats,
      totalNews,
      adminPosts,
      tiktokAccountsCount
    ] = await Promise.all([
      News.getStats(),
      News.count({ isActive: true }),
      News.count({ isAdminPost: true, isActive: true }),
      TikTokAccount.count({ isActive: true })
    ]);

    res.json({
      success: true,
      data: {
        totalNews,
        adminPosts,
        totalViews: stats.total_views || 0,
        totalLikes: stats.total_likes || 0,
        totalShares: stats.total_shares || 0,
        tiktokAccounts: tiktokAccountsCount
      }
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch admin stats'
    });
  }
});

// GET /api/admin/cleanup/stats - Get cleanup statistics
router.get('/cleanup/stats', async (req, res) => {
  try {
    const stats = await cleanupService.getCleanupStats();
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching cleanup stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch cleanup stats'
    });
  }
});

// POST /api/admin/cleanup/run - Manual cleanup trigger
router.post('/cleanup/run', async (req, res) => {
  try {
    const result = await cleanupService.runManualCleanup();
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error running manual cleanup:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to run cleanup'
    });
  }
});

module.exports = router;
