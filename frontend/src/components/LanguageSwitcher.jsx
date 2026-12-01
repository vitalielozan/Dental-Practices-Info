import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

const LanguageSwitcher = () => {
  const { i18n, t } = useTranslation('header');

  const handleLocaleChange = (newLocale) => {
    i18n.changeLanguage(newLocale);
  };

  return (
    <div className='dropdown dropdown-end'>
      <button type='button' aria-label={t('language')} className='btn btn-ghost btn-circle gap-2'>
        <Globe size={18} />
      </button>
      <ul className='dropdown-content menu p-2 shadow bg-base-100 rounded-box w-32 border border-base-300'>
        <li>
          <button
            onClick={() => handleLocaleChange('en')}
            className={`justify-between ${
              i18n.language === 'en' ? 'active' : ''
            }`}
          >
            English
            {i18n.language === 'en' && (
              <span className='badge badge-sm badge-info'>✓</span>
            )}
          </button>
        </li>
        <li>
          <button
            onClick={() => handleLocaleChange('de')}
            className={`justify-between ${
              i18n.language === 'de' ? 'active' : ''
            }`}
          >
            Deutsch
            {i18n.language === 'de' && (
              <span className='badge badge-sm badge-info'>✓</span>
            )}
          </button>
        </li>
      </ul>
    </div>
  );
};

export default LanguageSwitcher;
