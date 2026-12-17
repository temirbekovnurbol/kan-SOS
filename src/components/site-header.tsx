"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Preferences } from "@/app/preferences";
import { UiIcon } from "@/components/ui-icon";
import { supabaseBrowser } from "@/lib/supabase-browser";

interface Labels {
  home: string;
  requests: string;
  about: string;
  create: string;
}

export function SiteHeader({ lang, labels }: { lang: string; labels: Labels }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const menuLabel = lang === "ky" ? (menuOpen ? "Менюну жабуу" : "Менюну ачуу") : (menuOpen ? "Закрыть меню" : "Открыть меню");

  useEffect(() => {
    let active = true;
    try {
      const auth = supabaseBrowser().auth;
      const { data: { subscription } } = auth.onAuthStateChange((_event, session) => {
        if (active) setIsAuthenticated(Boolean(session));
      });
      void auth.getSession().then(({ data }) => {
        if (active) setIsAuthenticated(Boolean(data.session));
      }).catch(() => {
        if (active) setIsAuthenticated(false);
      });
      return () => {
        active = false;
        subscription.unsubscribe();
      };
    } catch {
      setIsAuthenticated(false);
      return () => { active = false; };
    }
  }, [pathname]);

  return <header className="site-header">
    <nav className="wrap header-nav" aria-label={lang === "ky" ? "Негизги меню" : "Главное меню"}>
      <Link className="brand" href="/" aria-label={lang === "ky" ? "Кан-SOS — башкы бет" : "Кан-SOS — главная"}>
        <span className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 48 56" fill="none">
            <path d="M24 2C17.7 12.2 5 26.2 5 37a19 19 0 1 0 38 0C43 26.2 30.3 12.2 24 2Z" fill="currentColor"/>
            <path d="M24 43.3c-1.1-1-10.4-8.5-10.4-14.2a6.1 6.1 0 0 1 10.4-4.3 6.1 6.1 0 0 1 10.4 4.3c0 5.7-9.3 13.2-10.4 14.2Z" fill="#fff"/>
          </svg>
        </span>
        <span className="brand-copy"><span className="brand-name">Кан-<strong>SOS</strong></span><span className="brand-tagline">{lang === "ky" ? "Жаныңда жардам" : "Помощь рядом"}</span></span>
      </Link>

      <div className={`links${menuOpen ? " is-open" : ""}`} id="site-navigation-links">
        <Link className="home-link" href="/" aria-current={pathname === "/" ? "page" : undefined} onClick={() => setMenuOpen(false)}>
          <UiIcon name="home" size={18}/>
          <span>{labels.home}</span>
        </Link>
        <Link href="/requests" aria-current={pathname === "/requests" ? "page" : undefined} onClick={() => setMenuOpen(false)}>{labels.requests}</Link>
        <Link href="/about" aria-current={pathname === "/about" ? "page" : undefined} onClick={() => setMenuOpen(false)}>{labels.about}</Link>
        <Link href={isAuthenticated ? "/profile" : "/login"} aria-current={isAuthenticated && pathname === "/profile" ? "page" : undefined} onClick={() => setMenuOpen(false)}>{isAuthenticated ? (lang === "ky" ? "Профиль" : "Профиль") : lang === "ky" ? "Кирүү" : "Войти"}</Link>
        <Link className="nav-cta" href="/requests/new" onClick={() => setMenuOpen(false)}>{labels.create}</Link>
      </div>

      <button className="menu-toggle" type="button" aria-label={menuLabel} aria-expanded={menuOpen} aria-controls="site-navigation-links" onClick={() => setMenuOpen(value => !value)}>
        <UiIcon name={menuOpen ? "close" : "menu"} size={21}/>
      </button>
      <Preferences lang={lang}/>
    </nav>
  </header>;
}
