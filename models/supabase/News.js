const { getSupabase } = require('../../config/database');

class News {
  constructor() {
    this.tableName = 'news';
  }

  async create(newsData) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from(this.tableName)
      .insert([{
        headline: newsData.headline,
        content: newsData.content,
        image: newsData.image,
        source: newsData.source,
        category: newsData.category,
        tags: newsData.tags || [],
        original_url: newsData.originalUrl,
        published_at: newsData.publishedAt || newsData.published_at,
        is_admin_post: newsData.isAdminPost || false,
        priority: newsData.priority || 0,
        likes: 0,
        shares: 0,
        views: 0,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async find(filters = {}, options = {}) {
    const supabase = getSupabase();
    let query = supabase.from(this.tableName).select('*');

    // Apply filters
    if (filters.isActive !== undefined) {
      query = query.eq('is_active', filters.isActive);
    }
    if (filters.category) {
      query = query.eq('category', filters.category);
    }
    if (filters.source) {
      query = query.eq('source', filters.source);
    }
    if (filters.isAdminPost !== undefined) {
      query = query.eq('is_admin_post', filters.isAdminPost);
    }
    if (filters.search) {
      query = query.or(`headline.ilike.%${filters.search}%,content.ilike.%${filters.search}%`);
    }

    // Apply sorting
    const sortBy = options.sortBy || 'published_at';
    const sortOrder = options.sortOrder === 'asc' ? true : false;
    query = query.order(sortBy, { ascending: sortOrder });

    // Apply pagination
    if (options.limit) {
      query = query.limit(options.limit);
    }
    if (options.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 20) - 1);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  async findById(id) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from(this.tableName)
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  }

  async findByUrl(originalUrl, source) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from(this.tableName)
      .select('*')
      .eq('original_url', originalUrl)
      .eq('source', source)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  }

  async update(id, updateData) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from(this.tableName)
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async delete(id) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from(this.tableName)
      .delete()
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async incrementField(id, field, amount = 1) {
    const supabase = getSupabase();
    const { data, error } = await supabase.rpc('increment_field', {
      table_name: this.tableName,
      row_id: id,
      field_name: field,
      increment_by: amount
    });

    if (error) throw error;
    return data;
  }

  async count(filters = {}) {
    const supabase = getSupabase();
    let query = supabase.from(this.tableName).select('*', { count: 'exact', head: true });

    // Apply filters
    if (filters.isActive !== undefined) {
      query = query.eq('is_active', filters.isActive);
    }
    if (filters.category) {
      query = query.eq('category', filters.category);
    }
    if (filters.isAdminPost !== undefined) {
      query = query.eq('is_admin_post', filters.isAdminPost);
    }

    const { count, error } = await query;
    if (error) throw error;
    return count;
  }

  async getDistinct(field, filters = {}) {
    const supabase = getSupabase();
    let query = supabase.from(this.tableName).select(field);

    // Apply filters
    if (filters.isActive !== undefined) {
      query = query.eq('is_active', filters.isActive);
    }

    const { data, error } = await query;
    if (error) throw error;
    
    // Extract unique values
    const uniqueValues = [...new Set(data.map(item => item[field]))];
    return uniqueValues.filter(Boolean);
  }

  async insertMany(newsArray) {
    const supabase = getSupabase();
    const formattedData = newsArray.map(news => ({
      headline: news.headline,
      content: news.content,
      image: news.image,
      source: news.source,
      category: news.category,
      tags: news.tags || [],
      original_url: news.originalUrl,
      published_at: news.publishedAt || news.published_at,
      is_admin_post: news.isAdminPost || false,
      priority: news.priority || 0,
      likes: 0,
      shares: 0,
      views: 0,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    const { data, error } = await supabase
      .from(this.tableName)
      .insert(formattedData)
      .select();

    if (error) throw error;
    return data;
  }

  async deleteMany(filters) {
    const supabase = getSupabase();
    let query = supabase.from(this.tableName).delete();

    if (filters.isAdminPost !== undefined) {
      query = query.eq('is_admin_post', filters.isAdminPost);
    }

    const { data, error } = await query.select();
    if (error) throw error;
    return data;
  }

  async getStats() {
    // Note: This requires a Supabase RPC function named `get_news_stats`.
    // SQL for the function:
    // CREATE OR REPLACE FUNCTION get_news_stats()
    // RETURNS TABLE(total_views BIGINT, total_likes BIGINT, total_shares BIGINT) AS $$
    // BEGIN
    //   RETURN QUERY
    //   SELECT
    //     SUM(views)::BIGINT AS total_views,
    //     SUM(likes)::BIGINT AS total_likes,
    //     SUM(shares)::BIGINT AS total_shares
    //   FROM
    //     news
    //   WHERE
    //     is_active = true;
    // END;
    // $$ LANGUAGE plpgsql;

    const supabase = getSupabase();
    const { data, error } = await supabase.rpc('get_news_stats');
    
    if (error) throw error;
    return data[0];
  }
}

module.exports = new News();
