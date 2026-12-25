import { type ReactNode, useLayoutEffect, useMemo, useState } from 'react';
import { detectLanguage, type Language, LanguageContext, saveLanguage } from './language';

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setCurrent] = useState(detectLanguage);

  // Tells screen readers and browser translation which language the page is in.
  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(
    () => ({
      language,
      setLanguage(next: Language) {
        saveLanguage(next);
        setCurrent(next);
      },
    }),
    [language],
  );
  return <LanguageContext value={value}>{children}</LanguageContext>;
}
