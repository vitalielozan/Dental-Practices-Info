import React, { useEffect, useLayoutEffect } from 'react';
import AppRoutes from '@/routes/AppRoutes.jsx';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { restoreSession } from '@/services/axiosInstance.js';
import Loader from '@/components/Loader.jsx';

function App() {
  const mode = useSelector((state) => state.praxen.mode);
  const status = useSelector((state) => state.users.status);
  const { t } = useTranslation('auth');

  useEffect(() => {
    void restoreSession();
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode === 'dark' ? 'dark' : 'light';
  }, [mode]);

  return (
    <>
      {status === 'restoring' && <Loader />}
      {status === 'unavailable' && (
        <div className='p-6 text-center'>
          <p role='alert'>{t('sessionUnavailable')}</p>
          <button type='button' className='btn mt-3' onClick={restoreSession}>{t('retrySession')}</button>
        </div>
      )}
      {(status === 'guest' || status === 'authenticated') && <AppRoutes />}
    </>
  );
}

export default App;
