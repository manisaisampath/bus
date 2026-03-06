// ============================================
// 🔧 PASTE YOUR SUPABASE CREDENTIALS BELOW
// Get them from: supabase.com → Project Settings → API
// ============================================
const SUPABASE_URL = 'https://teyzitdyrrymrlahwgju.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_a8g9623JQmz4wfeb-Tdh5Q_w4cWCQzb';
// ============================================

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    realtime: { params: { eventsPerSecond: 10 } }
});
