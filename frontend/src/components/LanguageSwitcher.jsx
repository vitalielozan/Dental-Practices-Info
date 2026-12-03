import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Globe } from 'lucide-react';
import { saveLanguage } from '@/services/browserPreferences.js';

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation('header');
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const id = useId();
  const code = i18n.language.toUpperCase();

  function close() {
    setOpen(false);
    button.current.focus();
  }

  return (
    <div className='df-language' onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={(event) => {
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        close();
      }
    }}>
      <button type='button' ref={button} className='df-icon-button df-language-button'
        aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}>
        <Globe size={18} aria-hidden='true' />
        <span className='sr-only'>{t('language')} </span><span>{code}</span>
        <ChevronDown size={14} aria-hidden='true' />
      </button>
      <ul className='df-language-options' id={id} hidden={!open}>
        {[['de', 'Deutsch'], ['en', 'English']].map(([code, label]) => (
          <li key={code}>
            <button type='button' lang={code} aria-pressed={i18n.language === code} onClick={() => {
              saveLanguage(code);
              void i18n.changeLanguage(code);
              close();
            }}>{label}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
