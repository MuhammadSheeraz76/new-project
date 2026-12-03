
/* ==========================================
   MS ENTERPRISES - PUBLIC THEME LOADER
========================================== */

(async function loadMSWebsiteTheme() {

  const THEME_SUPABASE_URL =
    "https://fibeglxfbmyiysvrxwgi.supabase.co";

const THEME_SUPABASE_KEY =
    "sb_publishable_Fas9wJPeUZYeLxqN6PXjsA_m9BwF-y8";

  const defaults = {
    primary: "#002B60",
    accent: "#20C6C8",
    background: "#FFFFFF",
    text: "#172033"
  };

  function validColor(value, fallback) {
    return /^#[0-9a-fA-F]{6}$/.test(value || "")
      ? value
      : fallback;
  }

  function applyTheme(theme) {

    const root = document.documentElement;

    root.style.setProperty(
      "--ms-primary",
      theme.primary
    );

    root.style.setProperty(
      "--ms-accent",
      theme.accent
    );

    root.style.setProperty(
      "--ms-background",
      theme.background
    );

    root.style.setProperty(
      "--ms-text",
      theme.text
    );

    const meta = document.querySelector(
      'meta[name="theme-color"]'
    );

    if (meta) {
      meta.setAttribute("content", theme.primary);
    }

  }

  // Apply default theme immediately
  applyTheme(defaults);

  try {

    if (
      !window.supabase ||
      !window.supabase.createClient
    ) {
      throw new Error("Supabase library is unavailable.");
    }

    const client = window.supabase.createClient(
    THEME_SUPABASE_URL,
    THEME_SUPABASE_KEY
);

    const { data, error } = await client
      .from("website_theme_settings")
      .select(`
        primary_color,
        accent_color,
        background_color,
        text_color
      `)
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return;
    }

    applyTheme({

      primary: validColor(
        data.primary_color,
        defaults.primary
      ),

      accent: validColor(
        data.accent_color,
        defaults.accent
      ),

      background: validColor(
        data.background_color,
        defaults.background
      ),

      text: validColor(
        data.text_color,
        defaults.text
      )

    });

    console.info("MS Enterprises theme loaded.");

  } catch (error) {

    console.error(
      "Website theme could not be loaded:",
      error
    );

  }

})();
