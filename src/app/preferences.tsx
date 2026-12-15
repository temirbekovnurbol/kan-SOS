"use client";

import { useEffect, useState } from "react";

export function Preferences({ lang }: { lang: string }) {
  const [large, setLarge] = useState(false);

  useEffect(() => {
    const enabled = localStorage.getItem("largeText") === "1";
    setLarge(enabled);
    document.documentElement.style.fontSize = enabled ? "19px" : "17px";
  }, []);

  function toggleLargeText() {
    const enabled = !large;
    setLarge(enabled);
    localStorage.setItem("largeText", enabled ? "1" : "0");
    document.documentElement.style.fontSize = enabled ? "19px" : "17px";
  }

  function setLang(value: string) {
    document.cookie = `lang=${value}; path=/; max-age=31536000; samesite=lax`;
    location.reload();
  }

  return <div className="header-tools">
    <button className="font-toggle" type="button" aria-label={lang === "ky" ? "Чоң шрифт" : "Крупный шрифт"} aria-pressed={large} onClick={toggleLargeText}>Aa</button>
    <div className="language-switch" role="group" aria-label={lang === "ky" ? "Тил" : "Язык"}>
      <button type="button" className={lang === "ru" ? "selected" : ""} aria-pressed={lang === "ru"} onClick={() => setLang("ru")}>RU</button>
      <button type="button" className={lang === "ky" ? "selected" : ""} aria-pressed={lang === "ky"} onClick={() => setLang("ky")}>KG</button>
    </div>
  </div>;
}
