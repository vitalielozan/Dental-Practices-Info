import { lazy, Suspense, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { setMode } from '@/state/praxenSlice.js';
import { isPublicDemo } from '@/services/publicDemo.js';
import Brand from './Brand.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';

const UserSettings = lazy(() => import('./users/UserSettings.jsx'));
const links = [['/', 'home'], ['/praxen', 'praxen'], ['/about', 'about']];

export default function Header({ compact = false, workspace = false }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileId = useId();
  const menuButton = useRef(null);
  const { pathname } = useLocation();
  const authenticated = useSelector((state) => state.users.status === 'authenticated');
  const mode = useSelector((state) => state.praxen.mode);
  const { t } = useTranslation('header');
  const dispatch = useDispatch();
  const ThemeIcon = mode === 'dark' ? Sun : Moon;

  return (
    <header className='df-header'>
      <nav className='df-container df-navigation' aria-label={t('navigation')} onKeyDown={(event) => {
        if (event.key === 'Escape' && mobileOpen && !event.defaultPrevented) {
          setMobileOpen(false);
          menuButton.current?.focus();
        }
      }}>
        <Brand />
        {!compact && !workspace && (
          <div className='df-navigation-links'>
            {links.map(([path, label]) => <NavLink key={path} to={path} end>{t(label)}</NavLink>)}
          </div>
        )}
        <div className='df-navigation-actions'>
          <LanguageSwitcher />
          <button type='button' className='df-icon-button' onClick={() => dispatch(setMode())}
            aria-label={t('theme')} aria-pressed={mode === 'dark'}>
            <ThemeIcon size={19} aria-hidden='true' />
          </button>
          {!compact && (
            <>
              {!isPublicDemo && <div className={workspace ? 'dash-header-account' : 'df-desktop-account'}>
                {authenticated ? <Suspense fallback={null}><UserSettings /></Suspense> :
                  <Link to='/login' className='btn btn-primary'>{t('login')}</Link>}
              </div>}
              {!workspace && <button type='button' ref={menuButton} className='df-icon-button df-mobile-toggle'
                aria-label={t('menu')} aria-expanded={mobileOpen} aria-controls={mobileId}
                onClick={() => setMobileOpen((open) => !open)}>
                {mobileOpen ? <X size={21} aria-hidden='true' /> : <Menu size={21} aria-hidden='true' />}
              </button>}
            </>
          )}
        </div>
        {!compact && !workspace && (
          <div id={mobileId} className='df-mobile-navigation' hidden={!mobileOpen}>
            {links.map(([path, label]) => (
              <NavLink key={path} to={path} end onClick={() => {
                if (pathname === path) menuButton.current?.focus();
                setMobileOpen(false);
              }}>{t(label)}</NavLink>
            ))}
            {authenticated ? (
              <Suspense fallback={null}>
                {mobileOpen && <UserSettings mobileOpen setMobileOpen={setMobileOpen} />}
              </Suspense>
            ) : !isPublicDemo && <Link to='/login' className='btn btn-primary' onClick={() => setMobileOpen(false)}>{t('login')}</Link>}
          </div>
        )}
      </nav>
    </header>
  );
}
