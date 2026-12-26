const url: string | undefined = import.meta.env.VITE_SUPABASE_URL;
const key: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** null when the project has no Supabase settings: public pages and the demo still work. */
export const supabaseConfig: { url: string; key: string } | null = url && key ? { url, key } : null;
