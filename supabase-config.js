window.SUPABASE_URL = "PASTE_YOUR_PROJECT_URL";
window.SUPABASE_ANON_KEY = "PASTE_YOUR_PUBLISHABLE_KEY";

window.supabaseClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);
