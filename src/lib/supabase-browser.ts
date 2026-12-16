import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function supabaseBrowser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Вход пока не настроен. Администратору нужно добавить публичные настройки Supabase.");
  // Cookie storage keeps the PKCE verifier available to the server callback
  // after Google or email redirects back to this site.
  client ??= createBrowserClient(url, key, {
    auth: { flowType: "pkce", detectSessionInUrl: false },
  });
  return client;
}
