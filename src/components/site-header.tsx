"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Preferences } from "@/app/preferences";

interface Labels {
  home: string;
  requests: string;
  donor: string;
  about: string;
  create: string;
}

export function SiteHeader({ lang, labels }: { lang: string; labels: Labels }) {
  const pathname = usePathname();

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

      <div className="links">
        <Link className="home-link" href="/" aria-current={pathname === "/" ? "page" : undefined}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m2 9 8-7 8 7v9h-6v-6H8v6H2V9Z" fill="currentColor"/></svg>
          <span>{labels.home}</span>
        </Link>
        <Link href="/requests" aria-current={pathname === "/requests" ? "page" : undefined}>{labels.requests}</Link>
        <Link href="/donor" aria-current={pathname === "/donor" ? "page" : undefined}>{labels.donor}</Link>
        <Link href="/about" aria-current={pathname === "/about" ? "page" : undefined}>{labels.about}</Link>
        <Link className="nav-cta" href="/requests/new">{labels.create}</Link>
      </div>

      <Preferences lang={lang}/>
    </nav>
  </header>;
}
