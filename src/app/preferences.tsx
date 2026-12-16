"use client";

import { useEffect, useState } from "react";

export function Preferences({ lang }: { lang: string }) {
  const [largeText, setLargeText] = useState(false);

  useEffect(() => {
    const enabled = localStorage.getItem("kan-sos-large-text") === "true";
    setLargeText(enabled);
    document.documentElement.classList.toggle("large-text", enabled);
  }, []);

  function setLang(value: string) {
    document.cookie = `lang=${value}; path=/; max-age=31536000; samesite=lax`;
    location.reload();
  }

  function toggleTextSize() {
    const enabled = !largeText;
    setLargeText(enabled);
    document.documentElement.classList.toggle("large-text", enabled);
    localStorage.setItem("kan-sos-large-text", String(enabled));
  }

  return <div className="header-tools">
    <button className="text-size-toggle" type="button" aria-label={lang === "ky" ? "Тексттин өлчөмүн өзгөртүү" : "Увеличить размер текста"} aria-pressed={largeText} onClick={toggleTextSize}>Aa</button>
    <div className="language-switch" role="group" aria-label={lang === "ky" ? "Тил" : "Язык"}>
      <button type="button" className={lang === "ru" ? "selected" : ""} aria-pressed={lang === "ru"} onClick={() => setLang("ru")}>RU</button>
      <button type="button" className={lang === "ky" ? "selected" : ""} aria-pressed={lang === "ky"} onClick={() => setLang("ky")}>KG</button>
    </div>
  </div>;
}
