import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import Loader from '@/components/Loader.jsx';

export default function MainLayout({ dashboard = false }) {
  const { t } = useTranslation('header');
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className='df-shell'>
      <a className='df-skip' href='#main-content'>{t('skip')}</a>
      <Header />
      <main id='main-content' tabIndex={-1} className={dashboard ? 'df-dashboard' : undefined}>
        <Suspense key={pathname} fallback={<Loader />}><Outlet /></Suspense>
      </main>
      <Footer />
    </div>
  );
}
