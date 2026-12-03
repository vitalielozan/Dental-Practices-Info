import React, { useEffect, useLayoutEffect } from 'react';
import AppRoutes from '@/routes/AppRoutes.jsx';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { restoreSession } from '@/services/axiosInstance.js';
import { isPublicDemo } from '@/services/publicDemo.js';
import { setSession } from '@/state/usersSlice.js';
import Loader from '@/components/Loader.jsx';

function App() {
  const mode = useSelector((state) => state.praxen.mode);
  const status = useSelector((state) => state.users.status);
  const { t } = useTranslation('auth');
  const dispatch = useDispatch();

  useEffect(() => {
    if (isPublicDemo) dispatch(setSession({ status: 'guest', user: null }));
    else void restoreSession();
  }, [dispatch]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode === 'dark' ? 'dark' : 'light';
  }, [mode]);

  return (
    <>
      {status === 'restoring' && <Loader route />}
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
