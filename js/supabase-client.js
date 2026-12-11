// Shared Supabase client helper for both Public Gallery and Admin Studio
window.ShiankBackend = (() => {
  const OVERRIDE_KEY = "shiank_supabase_override_v1";

  function getConfig() {
    const base = window.SHIANK_CONFIG || {};
    let override = {};
    try {
      const raw = localStorage.getItem(OVERRIDE_KEY);
      if (raw) override = JSON.parse(raw);
    } catch (_) {}

    const url = (base.SUPABASE_URL || override.SUPABASE_URL || "").trim().replace(/\/+$/, "");
    const anonKey = (base.SUPABASE_ANON_KEY || override.SUPABASE_ANON_KEY || "").trim();
    const bucket = (base.STORAGE_BUCKET || override.STORAGE_BUCKET || "wedding-photos").trim();
    const presets = Array.isArray(base.FAMILY_PRESETS) ? base.FAMILY_PRESETS : [];

    return { url, anonKey, bucket, presets, isConfigured: Boolean(url && anonKey) };
  }

  function saveOverrideConfig(url, anonKey) {
    localStorage.setItem(
      OVERRIDE_KEY,
      JSON.stringify({
        SUPABASE_URL: url.trim().replace(/\/+$/, ""),
        SUPABASE_ANON_KEY: anonKey.trim(),
        STORAGE_BUCKET: "wedding-photos"
      })
    );
  }

  function clearOverrideConfig() {
    localStorage.removeItem(OVERRIDE_KEY);
  }

  let clientInstance = null;
  function getClient() {
    const cfg = getConfig();
    if (!cfg.isConfigured || !window.supabase || !window.supabase.createClient) {
      return null;
    }
    if (!clientInstance) {
      clientInstance = window.supabase.createClient(cfg.url, cfg.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true
        }
      });
    }
    return clientInstance;
  }

  function resetClient() {
    clientInstance = null;
  }

  return {
    getConfig,
    saveOverrideConfig,
    clearOverrideConfig,
    getClient,
    resetClient
  };
})();
