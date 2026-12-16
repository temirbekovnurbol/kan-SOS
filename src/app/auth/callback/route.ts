import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const providerError = requestUrl.searchParams.get("error_description") || requestUrl.searchParams.get("error");

  const fail = (message: string) => {
    const target = new URL("/auth/error", requestUrl);
    target.searchParams.set("message", message);
    return NextResponse.redirect(target);
  };

  if (providerError) return fail(providerError.replaceAll("+", " "));
  if (!code) return fail("В ссылке возврата отсутствует код авторизации. Начните вход заново.");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return fail("На сайте не настроено подключение к Supabase.");

  const response = NextResponse.redirect(new URL("/profile?welcome=1", requestUrl));
  try {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) => {
          cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const target = new URL("/auth/error", requestUrl);
      target.searchParams.set("message", error.message);
      response.headers.set("Location", target.toString());
      return response;
    }

    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    const target = new URL("/auth/error", requestUrl);
    target.searchParams.set("message", error instanceof Error ? error.message : "Не удалось завершить вход.");
    response.headers.set("Location", target.toString());
    return response;
  }
}
