import { en, type Dictionary } from "./dictionaries/en";
import { hi } from "./dictionaries/hi";

/**
 * Regional-language support, honestly scoped: the architecture supports any number of
 * locales, and two are fully translated today (English, Hindi — India's two largest language
 * groups by speaker count). Adding e.g. Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada,
 * Malayalam, Punjabi or Odia is a copy-and-translate of dictionaries/en.ts (TypeScript enforces
 * the key shape via `satisfies Dictionary`, so a partial translation fails the build rather than
 * silently showing English or a blank string at runtime) plus one line in LOCALES below. There's
 * no professional translation vendor wired up here, so shipping a new language means getting it
 * translated and reviewed by a fluent speaker before adding the file — not something this session
 * can responsibly fabricate at bulk for nine more languages.
 */
export const LOCALES = {
  en: { label: "English", dictionary: en },
  hi: { label: "हिन्दी (Hindi)", dictionary: hi },
} as const satisfies Record<string, { label: string; dictionary: Dictionary }>;

export type Locale = keyof typeof LOCALES;
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: string): value is Locale {
  return value in LOCALES;
}

export function getDictionary(locale: Locale): Dictionary {
  return LOCALES[locale].dictionary;
}
