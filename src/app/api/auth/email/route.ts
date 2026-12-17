import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  action: z.enum(["login", "signup"]),
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(128),
});

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Недопустимый источник запроса." }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Проверьте почту и пароль." }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "Вход пока не настроен. Проверьте публичные настройки Supabase в Vercel." }, { status: 503 });
  }

  const cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }> = [];
  let cacheHeaders: Record<string, string> = {};
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies, headers) => {
        cookiesToSet.push(...cookies);
        cacheHeaders = { ...cacheHeaders, ...headers };
      },
    },
  });

  const { action, email, password } = parsed.data;
  const result = action === "login"
    ? await supabase.auth.signInWithPassword({ email, password })
    : await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: new URL("/auth/callback", request.url).toString() },
      });

  const response = result.error
    ? NextResponse.json({ error: result.error.message }, { status: 400 })
    : NextResponse.json({ ok: true, confirmationRequired: action === "signup" && !result.data.session });

  for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
  for (const [name, value] of Object.entries(cacheHeaders)) response.headers.set(name, value);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
