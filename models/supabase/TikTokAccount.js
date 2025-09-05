const { getSupabase } = require('../../config/database');

class TikTokAccount {
  constructor() {
    this.tableName = 'tiktok_accounts';
  }

  async create(accountData) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from(this.tableName)
      .insert([{
        username: accountData.username,
        display_name: accountData.displayName,
        category: accountData.category,
        description: accountData.description,
        followers: accountData.followers || 0,
        is_verified: accountData.isVerified || false,
        profile_image: accountData.profileImage,
        is_active: accountData.isActive !== undefined ? accountData.isActive : true,
        priority: accountData.priority || 0,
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
    if (filters.isVerified !== undefined) {
      query = query.eq('is_verified', filters.isVerified);
    }
    if (filters.minPriority !== undefined) {
      query = query.gte('priority', filters.minPriority);
    }

    // Apply sorting
    const sortBy = options.sortBy || 'priority';
    const sortOrder = options.sortOrder === 'asc' ? true : false;
    query = query.order(sortBy, { ascending: sortOrder });

    // Secondary sort by followers
    if (sortBy !== 'followers') {
      query = query.order('followers', { ascending: false });
    }

    // Apply pagination
    if (options.limit) {
      query = query.limit(options.limit);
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

  async findByUsername(username) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from(this.tableName)
      .select('*')
      .eq('username', username)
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

  async insertMany(accountsArray) {
    const supabase = getSupabase();
    const formattedData = accountsArray.map(account => ({
      username: account.username,
      display_name: account.displayName,
      category: account.category,
      description: account.description,
      followers: account.followers || 0,
      is_verified: account.isVerified || false,
      profile_image: account.profileImage,
      is_active: account.isActive !== undefined ? account.isActive : true,
      priority: account.priority || 0,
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

  async deleteMany(filters = {}) {
    const supabase = getSupabase();
    let query = supabase.from(this.tableName).delete();

    // Only allow deletion with explicit filters to prevent accidental full table deletion
    if (Object.keys(filters).length === 0) {
      throw new Error('Cannot delete all records without explicit filters');
    }

    if (filters.category) {
      query = query.eq('category', filters.category);
    }
    if (filters.isActive !== undefined) {
      query = query.eq('is_active', filters.isActive);
    }

    const { data, error } = await query.select();
    if (error) throw error;
    return data;
  }
}

module.exports = new TikTokAccount();
