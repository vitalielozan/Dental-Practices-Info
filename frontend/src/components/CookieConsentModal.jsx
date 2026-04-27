import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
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
  const initialized = useRef(false);
  const [visible, setVisible] = useState(false);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [showPrefs, setShowPrefs] = useState(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const storedConsent = localStorage.getItem(CONSENT_KEY);
    const storedPrefs = safeParse(localStorage.getItem(PREFS_KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisible(!storedConsent);
    if (storedPrefs) {
      setPrefs({ ...DEFAULT_PREFS, ...storedPrefs, necessary: true });
    }
  }, []);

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

  if (!visible) return null;

  return (
    <dialog open className='modal modal-bottom sm:modal-middle'>
      <div className='modal-box'>
        <h3 className='font-bold text-lg'>{t('title')}</h3>

        <p className='py-2'>
          {t('description')}{' '}
          <Link to='/privacy' className='link link-primary'>
            {t('privacyLinkText')}
          </Link>
        </p>

        <button
          className='link link-primary'
          onClick={() => setShowPrefs((p) => !p)}
        >
          {t('manage')}
        </button>

        {showPrefs && (
          <div className='mt-4 p-4 bg-base-200 rounded-xl'>
            <h4 className='font-semibold'>{t('preferencesTitle')}</h4>

            <div className='mt-3 space-y-3'>
              {/* NECESSARY */}
              <div className='flex justify-between items-center'>
                <div>
                  <p className='font-medium'>{t('necessary.title')}</p>
                  <p className='text-sm opacity-70'>{t('necessary.desc')}</p>
                </div>
                <input type='checkbox' className='toggle' checked readOnly />
              </div>

              {/* ANALYTICS */}
              <div className='flex justify-between items-center'>
                <div>
                  <p className='font-medium'>{t('analytics.title')}</p>
                  <p className='text-sm opacity-70'>{t('analytics.desc')}</p>
                </div>
                <input
                  type='checkbox'
                  className='toggle'
                  checked={prefs.analytics}
                  onChange={() => togglePref('analytics')}
                />
              </div>

              {/* MARKETING */}
              <div className='flex justify-between items-center'>
                <div>
                  <p className='font-medium'>{t('marketing.title')}</p>
                  <p className='text-sm opacity-70'>{t('marketing.desc')}</p>
                </div>
                <input
                  type='checkbox'
                  className='toggle'
                  checked={prefs.marketing}
                  onChange={() => togglePref('marketing')}
                />
              </div>
            </div>
          </div>
        )}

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
