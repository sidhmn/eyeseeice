import { useContext, useId } from 'react';
import { type Language, LanguageContext, LANGUAGES, useText } from '../i18n/language';

export function LanguageSelect() {
  const { language, setLanguage } = useContext(LanguageContext);
  const text = useText();
  const id = useId();

  return (
    <div className="language">
      <label htmlFor={id}>{text.language}</label>
      <select
        id={id}
        value={language}
        onChange={(event) => setLanguage(event.target.value as Language)}
      >
        {Object.entries(LANGUAGES).map(([code, { name }]) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}
