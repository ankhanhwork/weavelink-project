"use client";

import { LANG_COOKIE, type Lang } from "./language";

// The cookie only selects interface wording; it never affects data, prices or permissions.
export function LanguageToggle({ lang, className }: { lang: Lang; className?: string }) {
  const choose = (next: Lang) => {
    if (next === lang) return;
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  };
  return (
    <div className={`language-toggle ${className ?? ""}`} role="group" aria-label={lang === "vi" ? "Ngôn ngữ" : "Language"}>
      <button type="button" aria-pressed={lang === "en"} onClick={() => choose("en")}>EN</button>
      <button type="button" aria-pressed={lang === "vi"} onClick={() => choose("vi")}>VN</button>
    </div>
  );
}
