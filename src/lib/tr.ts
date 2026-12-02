// UI text translation for pages written with English literals.
// tr("Total Enrolled") returns the Hindi phrase from src/locales/phrases-hi.ts when the
// app language is Hindi (the default), else the English text. Unknown phrases fall back
// to English. Components that call tr() must also call useLanguage() so they re-render
// when the language is switched.
import { PHRASES_HI } from "@/locales/phrases-hi";

export function currentLanguage(): "hi" | "en" {
  try {
    return localStorage.getItem("appLanguage") === "en" ? "en" : "hi";
  } catch {
    return "hi";
  }
}

export function tr(text: string): string {
  if (currentLanguage() === "en" || !text) return text;
  const core = text.trim();
  const hi = PHRASES_HI[core];
  if (!hi) return text;
  const lead = text.slice(0, text.length - text.trimStart().length);
  const trail = text.slice(text.trimEnd().length);
  return lead + hi + trail;
}
