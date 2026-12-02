import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const CONSENT_KEY = 'cookieConsent';
const PREFS_KEY = 'cookiePreferences';

const DEFAULT_PREFS = {
  necessary: true,
  analytics: false,
  marketing: false,
};

const safeParse = (value) => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

function CookieConsentModal() {
  const { t } = useTranslation('cookies');
  const [visible, setVisible] = useState(() => !localStorage.getItem(CONSENT_KEY));
  const { pathname } = useLocation();
  const dialog = useRef(null);
  const showConsent = visible && pathname !== '/privacy';
  const [prefs, setPrefs] = useState(() => ({
    ...DEFAULT_PREFS,
    ...safeParse(localStorage.getItem(PREFS_KEY)),
    necessary: true,
  }));
  const [showPrefs, setShowPrefs] = useState(false);

  useEffect(() => {
    if (showConsent && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [showConsent]);

  const persistConsent = (consentValue, nextPrefs) => {
    const normalized = { ...nextPrefs, necessary: true };
    localStorage.setItem(CONSENT_KEY, consentValue);
    localStorage.setItem(PREFS_KEY, JSON.stringify(normalized));
    setPrefs(normalized);
    setVisible(false);
  };

  const acceptAll = () => {
    persistConsent('all', {
      necessary: true,
      analytics: true,
      marketing: true,
    });
  };

  const rejectNonEssential = () => {
    persistConsent('necessary', {
      necessary: true,
      analytics: false,
      marketing: false,
    });
  };

  const savePreferences = () => {
    persistConsent('custom', prefs);
  };

  const togglePref = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!showConsent) return null;

  return (
    <dialog ref={dialog} className='modal modal-bottom sm:modal-middle' aria-labelledby='cookie-consent-title'
      onCancel={(event) => event.preventDefault()}>
      <div className='modal-box'>
        <h2 id='cookie-consent-title' className='font-bold text-lg'>{t('title')}</h2>

        <p className='py-2'>
          {t('description')}{' '}
          <Link to='/privacy' className='link link-primary'>
            {t('privacyLinkText')}
          </Link>
        </p>

        <button
          className='link link-primary'
          aria-expanded={showPrefs} aria-controls='cookie-preferences'
          onClick={() => setShowPrefs((p) => !p)}
        >
          {t('manage')}
        </button>

        <div id='cookie-preferences' hidden={!showPrefs} className='mt-4 p-4 bg-base-200 rounded-xl'>
          <h3 className='font-semibold'>{t('preferencesTitle')}</h3>
          <div className='mt-3 space-y-3'>
            {Object.keys(DEFAULT_PREFS).map((key) => (
              <label key={key} className='flex min-h-11 items-center justify-between gap-3'>
                <span>
                  <span className='block font-medium'>{t(`${key}.title`)}</span>
                  <span className='df-muted text-sm' id={`cookie-${key}-description`}>{t(`${key}.desc`)}</span>
                </span>
                <input type='checkbox' className='toggle shrink-0' checked={prefs[key]} disabled={key === 'necessary'}
                  aria-label={t(`${key}.title`)} aria-describedby={`cookie-${key}-description`} onChange={() => togglePref(key)} />
              </label>
            ))}
          </div>
        </div>

        <div className='modal-action flex flex-col sm:flex-row gap-2'>
          <button className='btn' onClick={rejectNonEssential}>
            {t('rejectAll')}
          </button>
          <button className='btn btn-primary' onClick={acceptAll}>
            {t('acceptAll')}
          </button>
          {showPrefs && (
            <button className='btn' onClick={savePreferences}>
              {t('save')}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}

export default CookieConsentModal;
