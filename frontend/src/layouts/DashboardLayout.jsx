import { Suspense, useEffect, useId, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useMatch } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Building2, CalendarDays, Heart, LayoutGrid, Menu, Search, Settings, Star, X } from 'lucide-react';
import Header from '@/components/Header.jsx';
import Loader from '@/components/Loader.jsx';
import './dashboard.css';

const navigation = {
  patient: [
    ['/patient-home', 'overview', LayoutGrid],
    ['/patient-appointments', 'appointments', CalendarDays],
    ['/patient-favorites', 'favorites', Heart],
    ['/patient-settings', 'account', Settings],
  ],
  dentist: [
    ['/dentist-dashboard', 'overview', LayoutGrid],
    ['/dentist-practices', 'practices', Building2],
    ['/dentist-appointments', 'requests', CalendarDays],
    ['/dentist-reviews', 'reviews', Star],
    ['/dentist-settings', 'account', Settings],
  ],
};

export default function DashboardLayout({ role }) {
  const { t } = useTranslation(['dashboard', 'header']);
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);
  const primary = useRef(null);
  const toggle = useRef(null);
  const sidebar = useId();
  const [open, setOpen] = useState(false);
  const detail = useMatch('/dentist-praxen/:id');
  const edit = useMatch('/edit-praxis/:id');
  const create = useMatch('/add-praxis');

  useEffect(() => {
    window.scrollTo(0, 0);
    if (previousPath.current !== pathname) primary.current?.focus({ preventScroll: true });
    previousPath.current = pathname;
  }, [pathname]);

  return (
    <div className='df-shell' onKeyDown={(event) => {
      if (event.key === 'Escape' && open && !event.defaultPrevented) {
        setOpen(false);
        toggle.current?.focus();
      }
    }}>
      <a className='df-skip' href='#main-content'>{t('header:skip')}</a>
      <Header workspace />
      <div className='dash-layout'>
        <div className='dash-mobile-bar'>
          <span>{t(`workspace.${role}`)}</span>
          <button type='button' className='btn' ref={toggle} aria-controls={sidebar}
            aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            {open ? <X size={18} aria-hidden='true' /> : <Menu size={18} aria-hidden='true' />}
            {t('menu')}
          </button>
        </div>
        <aside id={sidebar} className={`dash-sidebar ${open ? 'dash-sidebar--open' : ''}`}>
          <p className='dash-sidebar-title'>{t(`workspace.${role}`)}</p>
          <nav aria-label={t('navigation')}>
            <ul>
              {navigation[role].map(([path, label, Icon]) => {
                const inPractice = label === 'practices' && Boolean(detail || edit || create);
                const active = pathname.replace(/\/$/, '') === path;
                return (
                  <li key={path}>
                    <Link to={path} aria-current={active ? 'page' : inPractice ? 'location' : undefined}
                      className={active || inPractice ? 'dash-active' : undefined}
                      onClick={() => {
                        if (open && active) toggle.current?.focus();
                        setOpen(false);
                      }}>
                      <Icon size={19} aria-hidden='true' />{t(label)}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link className='dash-directory' to='/praxen'><Search size={19} aria-hidden='true' />{t('directory')}</Link>
          </nav>
        </aside>
        <main className='dash-content' ref={primary} id='main-content' tabIndex={-1}>
          <Suspense key={pathname} fallback={<Loader />}><Outlet /></Suspense>
        </main>
      </div>
    </div>
  );
}
