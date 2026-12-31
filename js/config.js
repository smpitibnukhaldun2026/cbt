/*
 * ProctorCBT v2.0.0 (Murni Supabase) — konfigurasi frontend
 * Cukup isi 2 nilai dari Supabase Dashboard → Project Settings → Data API & API Keys:
 *   1. SUPABASE_URL      : Project URL (contoh: https://abcdefgh.supabase.co)
 *   2. SUPABASE_ANON_KEY : Kunci publik "anon" / "publishable" (BUKAN service_role!)
 *
 * Keamanan tetap terjaga penuh karena semua tabel terkunci RLS dan seluruh aksi
 * melewati fungsi server PostgreSQL (RPC pcbt_api) dengan token sesi HMAC-SHA256.
 */
window.APP_CONFIG = {
  SUPABASE_URL: 'https://ualestwfofbkxoxcakmu.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_YXeLOXEgNdj3ONPongFuVQ_1-MO-YNI'
};
