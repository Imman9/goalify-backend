const { getSupabase } = require('../config/database');

class News {
  static async create(data) {
    const supabase = getSupabase();
    
    const newsData = {
      headline: data.headline,
      content: data.content,
      image: data.image,
      source: data.source || 'Admin',
      category: data.category,
      tags: data.tags || [],
      original_url: data.originalUrl,
      published_at: data.publishedAt || new Date().toISOString(),
      is_admin_post: data.isAdminPost || false,
      priority: data.priority || 0,
      likes: 0,
      shares: 0,
      views: 0,
      is_active: true
    };

    const { data: result, error } = await supabase
      .from('news')
      .insert([newsData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create news: ${error.message}`);
    }

    return result;
  }

  static async find(filter = {}, options = {}) {
    const supabase = getSupabase();
    
    let query = supabase.from('news').select('*');

    // Apply filters
    if (filter.isAdminPost !== undefined) {
      query = query.eq('is_admin_post', filter.isAdminPost);
    }
    if (filter.isActive !== undefined) {
      query = query.eq('is_active', filter.isActive);
    }
    if (filter.category) {
      query = query.eq('category', filter.category);
    }
    if (filter.source) {
      query = query.eq('source', filter.source);
    }

    // Apply sorting
    if (options.sortBy) {
      const order = options.sortOrder === 'desc' ? false : true;
      query = query.order(options.sortBy, { ascending: order });
    } else {
      query = query.order('published_at', { ascending: false });
    }

    // Apply pagination
    if (options.limit) {
      query = query.limit(options.limit);
    }
    if (options.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 20) - 1);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch news: ${error.message}`);
    }

    return data || [];
  }

  static async findById(id) {
    const supabase = getSupabase();
    
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      throw new Error(`Failed to find news by ID: ${error.message}`);
    }

    return data;
  }

  static async update(id, updateData) {
    const supabase = getSupabase();
    
    const { data, error } = await supabase
      .from('news')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update news: ${error.message}`);
    }

    return data;
  }

  static async delete(id) {
    const supabase = getSupabase();
    
    const { data, error } = await supabase
      .from('news')
      .delete()
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to delete news: ${error.message}`);
    }

    return data;
  }

  static async count(filter = {}) {
    const supabase = getSupabase();
    
    let query = supabase.from('news').select('*', { count: 'exact', head: true });

    // Apply filters
    if (filter.isAdminPost !== undefined) {
      query = query.eq('is_admin_post', filter.isAdminPost);
    }
    if (filter.isActive !== undefined) {
      query = query.eq('is_active', filter.isActive);
    }

    const { count, error } = await query;

    if (error) {
      throw new Error(`Failed to count news: ${error.message}`);
    }

    return count || 0;
  }

  static async getStats() {
    const supabase = getSupabase();
    
    const { data, error } = await supabase
      .from('news')
      .select('likes, shares, views')
      .eq('is_active', true);

    if (error) {
      throw new Error(`Failed to get stats: ${error.message}`);
    }

    const stats = data.reduce((acc, item) => ({
      total_likes: acc.total_likes + (item.likes || 0),
      total_shares: acc.total_shares + (item.shares || 0),
      total_views: acc.total_views + (item.views || 0)
    }), { total_likes: 0, total_shares: 0, total_views: 0 });

    return stats;
  }
}

module.exports = News;
