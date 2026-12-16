export function Preferences({ lang }: { lang: string }) {
  function setLang(value: string) {
    document.cookie = `lang=${value}; path=/; max-age=31536000; samesite=lax`;
    location.reload();
  }

  return <div className="header-tools">
    <div className="language-switch" role="group" aria-label={lang === "ky" ? "Тил" : "Язык"}>
      <button type="button" className={lang === "ru" ? "selected" : ""} aria-pressed={lang === "ru"} onClick={() => setLang("ru")}>RU</button>
      <button type="button" className={lang === "ky" ? "selected" : ""} aria-pressed={lang === "ky"} onClick={() => setLang("ky")}>KG</button>
    </div>
  </div>;
}
