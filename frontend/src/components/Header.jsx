import React, { useState } from 'react';
import logo from '@/assets/images/logo.png';
import { Link, NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { setMode } from '@/state/praxenSlice.js';
import { Menu, X, Moon, Sun } from 'lucide-react';
import UserSettings from './users/UserSettings.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';

const Header = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const authenticated = useSelector((state) => state.users.status === 'authenticated');
  const mode = useSelector((state) => state.praxen.mode);
  const { t } = useTranslation('header');
  const dispatch = useDispatch();

  const toggleTheme = () => {
    dispatch(setMode());
  };

  return (
    <nav className='sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm dark:bg-gray-800 dark:border-gray-700'>
      <div className='mx-auto max-w-7xl px-2 sm:px-6 lg:px-8'>
        <div className='flex h-16 items-center justify-between'>
          <Link className='flex shrink-0 items-center gap-3' to='/'>
            <img className='h-8 w-auto' src={logo} alt={t('logoAlt')} />
            <span className='hidden md:block text-gray-900 text-xl font-bold dark:text-white'>
              {t('appTitle')}
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className='hidden md:flex md:ml-auto gap-2 items-center'>
            <LanguageSwitcher />
            <button
              onClick={toggleTheme}
              className='ml-2 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors'
              aria-label='Toggle theme'
            >
              {mode == 'light' ? (
                <Sun className='w-5 h-5 text-yellow-500' />
              ) : (
                <Moon className='w-5 h-5 text-gray-700 dark:text-gray-300' />
              )}
            </button>
            <NavLink
              to='/'
              className={({ isActive }) =>
                isActive
                  ? 'px-3 py-2 text-sm font-medium text-blue-600 border-b-2 border-blue-600'
                  : 'px-3 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors dark:text-gray-300'
              }
            >
              {t('home')}
            </NavLink>
            <NavLink
              to='/praxen'
              className={({ isActive }) =>
                isActive
                  ? 'px-3 py-2 text-sm font-medium text-blue-600 border-b-2 border-blue-600'
                  : 'px-3 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors dark:text-gray-300'
              }
            >
              {t('praxen')}
            </NavLink>
            <NavLink
              to='/about'
              className={({ isActive }) =>
                isActive
                  ? 'px-3 py-2 text-sm font-medium text-blue-600 border-b-2 border-blue-600'
                  : 'px-3 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors dark:text-gray-300'
              }
            >
              {t('about')}
            </NavLink>
            {!authenticated ? (
              <NavLink
                to='/login'
                className='ml-4 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors'
              >
                {t('login')}
              </NavLink>
            ) : (
              <UserSettings />
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className='md:hidden flex items-center gap-2'>
            <LanguageSwitcher />
            <button
              onClick={toggleTheme}
              className='p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors'
            >
              {mode == 'light' ? (
                <Sun className='w-5 h-5 text-yellow-500' />
              ) : (
                <Moon className='w-5 h-5 text-gray-700 dark:text-gray-300' />
              )}
            </button>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={t('menu')}
              aria-expanded={mobileOpen}
              className='p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors'
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className='md:hidden bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700'>
          <div className='flex flex-col p-4 gap-1'>
            <NavLink
              to='/'
              className={({ isActive }) =>
                isActive
                  ? 'px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg dark:bg-blue-900/30'
                  : 'px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors dark:text-gray-300 dark:hover:bg-gray-700'
              }
              onClick={() => setMobileOpen(false)}
            >
              {t('home')}
            </NavLink>
            <NavLink
              to='/praxen'
              className={({ isActive }) =>
                isActive
                  ? 'px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg dark:bg-blue-900/30'
                  : 'px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors dark:text-gray-300 dark:hover:bg-gray-700'
              }
              onClick={() => setMobileOpen(false)}
            >
              {t('praxen')}
            </NavLink>
            <NavLink
              to='/about'
              className={({ isActive }) =>
                isActive
                  ? 'px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg dark:bg-blue-900/30'
                  : 'px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors dark:text-gray-300 dark:hover:bg-gray-700'
              }
              onClick={() => setMobileOpen(false)}
            >
              {t('about')}
            </NavLink>
            {!authenticated ? (
              <NavLink
                to='/login'
                className='mt-2 px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors'
                onClick={() => setMobileOpen(false)}
              >
                {t('login')}
              </NavLink>
            ) : (
              <UserSettings mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Header;
