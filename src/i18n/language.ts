import { createContext, useContext } from 'react';
import { en, type Messages } from './en';
import { es } from './es';

export const LANGUAGES = {
  en: { name: 'English', messages: en },
  es: { name: 'Español', messages: es },
} satisfies Record<string, { name: string; messages: Messages }>;

export type Language = keyof typeof LANGUAGES;

const STORAGE_KEY = 'language';

const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && Object.hasOwn(LANGUAGES, value);

/** The saved choice, then the browser's preferred languages, then English. */
export function detectLanguage(): Language {
  const preferred = navigator.languages.map((tag) => tag.split('-')[0]);
  return [readSaved(), ...preferred].find(isLanguage) ?? 'en';
}

// Browsers can block storage. The choice then lasts until the page is closed.
function readSaved(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Nothing to do.
  }
}

export const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
}>({ language: 'en', setLanguage: () => {} });

/** The site's text in the current language. */
export function useText(): Messages {
  return LANGUAGES[useContext(LanguageContext).language].messages;
}
