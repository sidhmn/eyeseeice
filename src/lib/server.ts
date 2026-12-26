const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (Boolean(url) !== Boolean(key))
  throw new Error('Set both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, or neither.');

/** Null when no server is configured. Reports then stay in the browser. */
export const server = url && key ? { url, key } : null;
