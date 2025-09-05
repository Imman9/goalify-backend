const cron = require('node-cron');
const { getSupabase } = require('../config/database');

class CleanupService {
  constructor() {
    this.isRunning = false;
  }

  /**
   * Delete admin posts older than 2 days
   */
  async deleteOldAdminPosts() {
    try {
      console.log('🧹 Starting cleanup of old admin posts...');
      
      // Calculate date 2 days ago
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
      
      // Delete admin posts older than 2 days
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('news')
        .delete()
        .eq('is_admin_post', true)
        .lt('created_at', twoDaysAgo.toISOString());

      if (error) {
        console.error('❌ Error deleting old admin posts:', error);
        return { success: false, error: error.message };
      }

      const deletedCount = data ? data.length : 0;
      console.log(`✅ Cleanup completed. Deleted ${deletedCount} old admin posts`);
      
      return { 
        success: true, 
        deletedCount,
        cutoffDate: twoDaysAgo.toISOString()
      };
    } catch (error) {
      console.error('❌ Cleanup service error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Start scheduled cleanup job
   * Runs every day at 2:00 AM
   */
  startScheduledCleanup() {
    if (this.isRunning) {
      console.log('⚠️ Cleanup service is already running');
      return;
    }

    // Run every day at 2:00 AM
    cron.schedule('0 2 * * *', async () => {
      console.log('⏰ Running scheduled admin post cleanup...');
      await this.deleteOldAdminPosts();
    }, {
      scheduled: true,
      timezone: "UTC"
    });

    // Also run cleanup on startup (after 30 seconds delay)
    setTimeout(async () => {
      console.log('🚀 Running initial admin post cleanup...');
      await this.deleteOldAdminPosts();
    }, 30000);

    this.isRunning = true;
    console.log('✅ Admin post cleanup service started - runs daily at 2:00 AM UTC');
  }

  /**
   * Manual cleanup trigger (for testing or manual execution)
   */
  async runManualCleanup() {
    console.log('🔧 Manual cleanup triggered');
    return await this.deleteOldAdminPosts();
  }

  /**
   * Get cleanup statistics
   */
  async getCleanupStats() {
    try {
      const supabase = getSupabase();
      
      // Count current admin posts
      const { count: totalAdminPosts, error: countError } = await supabase
        .from('news')
        .select('*', { count: 'exact', head: true })
        .eq('is_admin_post', true);

      if (countError) {
        throw countError;
      }

      // Count admin posts older than 2 days
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

      const { count: oldAdminPosts, error: oldCountError } = await supabase
        .from('news')
        .select('*', { count: 'exact', head: true })
        .eq('is_admin_post', true)
        .lt('created_at', twoDaysAgo.toISOString());

      if (oldCountError) {
        throw oldCountError;
      }

      return {
        totalAdminPosts: totalAdminPosts || 0,
        oldAdminPosts: oldAdminPosts || 0,
        cutoffDate: twoDaysAgo.toISOString(),
        isRunning: this.isRunning
      };
    } catch (error) {
      console.error('❌ Error getting cleanup stats:', error);
      return { error: error.message };
    }
  }
}

module.exports = new CleanupService();
