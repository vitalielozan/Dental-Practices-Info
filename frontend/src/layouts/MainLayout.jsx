import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import Loader from '@/components/Loader.jsx';
import { normalizePagePath } from '@/services/pageMetadata.js';

export default function MainLayout() {
  const { t } = useTranslation('header');
  const { pathname } = useLocation();
  const directoryPage = ['/', '/praxen'].includes(normalizePagePath(pathname));

  return (
    <div className='df-shell'>
      <a className='df-skip' href='#main-content'>{t('skip')}</a>
      <Header />
      <main id='main-content' tabIndex={-1} className={directoryPage ? 'df-directory-main' : undefined}>
        <Suspense key={pathname} fallback={<Loader route />}><Outlet /></Suspense>
      </main>
      <Footer />
    </div>
  );
}
