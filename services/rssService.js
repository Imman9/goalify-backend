const Parser = require('rss-parser');
const cron = require('node-cron');
const News = require('../models/supabase/News');

const parser = new Parser({
  customFields: {
    item: ['media:content', 'enclosure']
  }
});

const RSS_FEEDS = [
  // BBC Sport
  {
    url: 'http://feeds.bbci.co.uk/sport/rss.xml',
    source: 'BBC Sport',
    category: 'Latest'
  },
  {
    url: 'http://feeds.bbci.co.uk/sport/football/rss.xml',
    source: 'BBC Sport',
    category: 'Latest'
  },
  {
    url: 'http://feeds.bbci.co.uk/sport/tennis/rss.xml',
    source: 'BBC Sport',
    category: 'Latest'
  },
  {
    url: 'http://feeds.bbci.co.uk/sport/formula1/rss.xml',
    source: 'BBC Sport',
    category: 'Latest'
  },
  // ESPN
  {
    url: 'https://www.espn.com/espn/rss/news',
    source: 'ESPN',
    category: 'Latest'
  },
  {
    url: 'https://www.espn.com/espn/rss/soccer/news',
    source: 'ESPN',
    category: 'Latest'
  },
  {
    url: 'https://www.espn.com/espn/rss/nba/news',
    source: 'ESPN',
    category: 'Latest'
  },
  {
    url: 'https://www.espn.com/espn/rss/nfl/news',
    source: 'ESPN',
    category: 'Latest'
  },
  // Sky Sports
  {
    url: 'https://www.skysports.com/rss/12040',
    source: 'Sky Sports',
    category: 'Latest'
  },
  {
    url: 'https://www.skysports.com/rss/11095',
    source: 'Sky Sports',
    category: 'Latest'
  },
  // The Guardian Sport
  {
    url: 'https://www.theguardian.com/uk/sport/rss',
    source: 'The Guardian',
    category: 'Latest'
  },
  {
    url: 'https://www.theguardian.com/football/rss',
    source: 'The Guardian',
    category: 'Latest'
  },
  // Google News (Team-specific)
  {
    url: 'https://news.google.com/rss/search?q=football',
    source: 'Google News',
    category: 'Latest'
  },
  {
    url: 'https://news.google.com/rss/search?q=arsenal',
    source: 'Google News',
    category: 'Latest'
  },
  {
    url: 'https://news.google.com/rss/search?q=NBA',
    source: 'Google News',
    category: 'Latest'
  },
  // Original feeds (keep for compatibility)
  {
    url: 'https://www.101greatgoals.com/feed/',
    source: '101GreatGoals',
    category: 'Latest'
  },
  {
    url: 'https://www.90min.com/posts.rss',
    source: '90min',
    category: 'Latest'
  },
  {
    url: 'https://www.fourfourtwo.com/feeds.xml',
    source: 'FourFourTwo',
    category: 'Latest'
  }
];

const extractImageFromContent = (item) => {
  // Try to get image from media:content
  if (item['media:content'] && item['media:content'].$ && item['media:content'].$.url) {
    return item['media:content'].$.url;
  }
  
  // Try to get image from enclosure
  if (item.enclosure && item.enclosure.url) {
    return item.enclosure.url;
  }
  
  // Try to extract image from content/description
  const content = item.content || item.description || '';
  const imgMatch = content.match(/<img[^>]+src="([^">]+)"/i);
  if (imgMatch) {
    return imgMatch[1];
  }
  
  // Default placeholder
  return `https://via.placeholder.com/400x250/3b82f6/ffffff?text=${encodeURIComponent(item.source || 'Football')}`;
};

const categorizeNews = (title, content) => {
  const text = (title + ' ' + content).toLowerCase();
  
  if (text.includes('transfer') || text.includes('signing') || text.includes('deal') || text.includes('move')) {
    return 'Transfers';
  }
  if (text.includes('injury') || text.includes('injured') || text.includes('fitness') || text.includes('medical')) {
    return 'Injuries';
  }
  if (text.includes('champions league') || text.includes('ucl') || text.includes('european')) {
    return 'Champions League';
  }
  if (text.includes('premier league') || text.includes('epl')) {
    return 'Premier League';
  }
  if (text.includes('la liga') || text.includes('spanish')) {
    return 'La Liga';
  }
  if (text.includes('serie a') || text.includes('italian')) {
    return 'Serie A';
  }
  if (text.includes('bundesliga') || text.includes('german')) {
    return 'Bundesliga';
  }
  if (text.includes('highlight') || text.includes('goal') || text.includes('video')) {
    return 'Highlights';
  }
  
  return 'Latest';
};

const extractTags = (title, content) => {
  const text = (title + ' ' + content).toLowerCase();
  const tags = [];
  
  // Common football terms
  const footballTerms = [
    'messi', 'ronaldo', 'mbappe', 'haaland', 'neymar',
    'manchester united', 'manchester city', 'liverpool', 'chelsea', 'arsenal',
    'real madrid', 'barcelona', 'psg', 'bayern', 'juventus',
    'premier league', 'champions league', 'world cup', 'euro'
  ];
  
  footballTerms.forEach(term => {
    if (text.includes(term)) {
      tags.push(term);
    }
  });
  
  return tags.slice(0, 5); // Limit to 5 tags
};

const fetchRSSFeed = async (feedConfig) => {
  try {
    console.log(`📡 Fetching RSS feed: ${feedConfig.source}`);
    const feed = await parser.parseURL(feedConfig.url);
    
    const articles = [];
    
    for (const item of feed.items.slice(0, 10)) { // Limit to 10 latest articles per feed
      // Check if article already exists by URL
      const existingArticle = await News.findByUrl(item.link, feedConfig.source);
      if (existingArticle) {
        continue; // Skip if already exists
      }
      
      const image = extractImageFromContent(item);
      const category = categorizeNews(item.title, item.contentSnippet || item.description || '');
      const tags = extractTags(item.title, item.contentSnippet || item.description || '');
      
      const pubDate = new Date(item.pubDate || item.isoDate);
      const publishedAt = isNaN(pubDate.getTime()) ? new Date() : pubDate;

      const newsArticle = {
        headline: item.title.substring(0, 200),
        content: item.contentSnippet || item.description || item.title,
        image: image,
        source: feedConfig.source,
        category: category,
        tags: tags,
        originalUrl: item.link,
        publishedAt: publishedAt,
        isAdminPost: false,
        priority: 1
      };
      
      articles.push(newsArticle);
    }
    
    if (articles.length > 0) {
      try {
        await News.insertMany(articles);
        console.log(`✅ Added ${articles.length} articles from ${feedConfig.source}`);
      } catch (err) {
        // Fallback: insert one by one if batch insert fails
        let successCount = 0;
        for (const article of articles) {
          try {
            await News.create(article);
            successCount++;
          } catch (insertErr) {
            console.error(`Failed to insert article: ${article.headline} - Error: ${insertErr.message}`);
          }
        }
        console.log(`✅ Added ${successCount} articles from ${feedConfig.source} (fallback method)`);
        return successCount;
      }
    }
    
    return articles.length;
  } catch (error) {
    console.error(`❌ Error fetching RSS feed ${feedConfig.source}:`, error.message);
    return 0;
  }
};

const updateAllFeeds = async () => {
  console.log('🔄 Starting RSS feed update...');
  let totalArticles = 0;
  
  for (const feedConfig of RSS_FEEDS) {
    const count = await fetchRSSFeed(feedConfig);
    totalArticles += count;
    
    // Add delay between requests to be respectful
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  console.log(`📰 RSS update complete. Added ${totalArticles} new articles.`);
  
  // Clean up old articles (keep only last 1000)
  const allArticles = await News.find({ isAdminPost: false }, { sortBy: 'published_at', sortOrder: 'desc' });
  
  if (allArticles.length > 1000) {
    const articlesToDelete = allArticles.slice(1000);
    for (const article of articlesToDelete) {
      await News.delete(article.id);
    }
    console.log(`🗑️ Cleaned up ${articlesToDelete.length} old articles`);
  }
};

const startScheduledUpdates = () => {
  // Update feeds every 30 minutes
  cron.schedule('*/30 * * * *', () => {
    updateAllFeeds();
  });
  
  // Initial update on startup
  setTimeout(() => {
    updateAllFeeds();
  }, 5000);
  
  console.log('⏰ RSS feed scheduler started (updates every 30 minutes)');
};

module.exports = {
  updateAllFeeds,
  startScheduledUpdates,
  fetchRSSFeed
};
