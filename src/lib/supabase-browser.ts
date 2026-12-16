import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function supabaseBrowser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Вход пока не настроен. Администратору нужно добавить публичные настройки Supabase.");
  client ??= createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      // /auth/callback exchanges the PKCE code explicitly. Keep automatic URL
      // detection off so the one-time code is never exchanged twice.
      detectSessionInUrl: false,
      flowType: "pkce",
    },
  });
  return client;
}
