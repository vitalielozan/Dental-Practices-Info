import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { logoutSession } from '@/services/axiosInstance.js';
import { getInitials } from '@/services/helper.js';
import { toast } from 'react-toastify/unstyled';
import ProfileAvatar from './ProfileAvatar.jsx';
import UserDelete from './UserDelete.jsx';
import UserPassword from './UserPassword.jsx';
import UserImage from './UserImage.jsx';
import {
  LogOut,
  Plus,
  Trash2,
  Image,
  Key,
  LayoutDashboard,
  Settings,
} from 'lucide-react';

const UserSettings = ({ mobileOpen, setMobileOpen }) => {
  const { t } = useTranslation(['userSettings', 'auth', 'dashboard']);
  const currentUser = useSelector((state) => state.users.currentUser);
  const [loggingOut, setLoggingOut] = useState(false);
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const optionsId = useId();

  const handleLogout = async (event) => {
    event.preventDefault();
    if (loggingOut) return;
    setLoggingOut(true);
    setOpen(false);
    setMobileOpen?.(false);
    try {
      await logoutSession();
      // The protected route can unmount as soon as the session is cleared.
      window.location.assign('/');
    } catch {
      toast.error(t('auth:logoutFailed'));
    } finally {
      setLoggingOut(false);
    }
  };

  const closeDropdown = () => {
    setOpen(false);
    setMobileOpen?.(false);
  };

  return (
    <div
      className={`dropdown ${mobileOpen ? 'dropdown-start' : 'dropdown-end'} ${open ? 'dropdown-open' : ''}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open && !event.defaultPrevented) {
          event.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        type='button'
        ref={trigger}
        aria-label={`${t('accountMenu')} ${getInitials(currentUser?.fullName) || ''}`.trim()}
        aria-expanded={open} aria-controls={optionsId} onClick={() => setOpen((value) => !value)}
        className='btn btn-ghost btn-circle avatar'
      >
        <ProfileAvatar user={currentUser} />
      </button>
      <ul
        id={optionsId}
        hidden={!open}
        className='menu dropdown-content bg-base-100 border border-base-300 rounded-box z-1 mt-2 w-64 p-2 shadow-lg df-account-options'
      >
        <li className='px-3 py-2 border-b flex flex-col'>
          <p className='font-semibold'>
            {currentUser?.fullName || t('noName')}
          </p>

          {currentUser?.email && <span className='text-sm df-muted wrap-break-word'>{currentUser.email}</span>}
        </li>

        {currentUser?.role === 'dentist' ? (
          <>
            <li onClick={closeDropdown}>
              <Link
                to='/dentist-practices'
                className='flex items-center gap-4 px-3 py-2 rounded-lg'
              >
                <LayoutDashboard className='w-5 h-5' />
                {t('userSettings:myPractices')}
              </Link>
            </li>
            <li onClick={closeDropdown}>
              <Link
                to='/add-praxis'
                className='flex items-center gap-4 px-3 py-2 rounded-lg'
              >
                <Plus className='w-5 h-5' />
                {t('userSettings:addPractice')}
              </Link>
            </li>
          </>
        ) : (
          <>
            <li onClick={closeDropdown}>
              <Link
                to='/patient-home'
                className='flex items-center gap-4 px-3 py-2 rounded-lg'
              >
                <LayoutDashboard className='w-5 h-5' />
                {t('dashboard:overview')}
              </Link>
            </li>
            <li onClick={closeDropdown}>
              <Link
                to='/patient-appointments'
                className='flex items-center gap-4 px-3 py-2 rounded-lg'
              >
                <Plus className='w-5 h-5' />
                {t('userSettings:myAppointments')}
              </Link>
            </li>
            <li onClick={closeDropdown}>
              <Link
                to='/patient-favorites'
                className='flex items-center gap-4 px-3 py-2 rounded-lg'
              >
                <Plus className='w-5 h-5' />
                {t('userSettings:favorites')}
              </Link>
            </li>
          </>
        )}
        <li>
          <Link to={currentUser?.role === 'dentist' ? '/dentist-settings' : '/patient-settings'} onClick={closeDropdown}>
            <Settings size={19} aria-hidden='true' />
            {t('dashboard:account')}
          </Link>
        </li>
        <li>
          <div className='flex items-center gap-4 rounded-lg px-3 py-2'>
            <Image className='w-5 h-5' />
            <UserImage />
          </div>
        </li>
        <li>
          <div className='flex items-center gap-4 rounded-lg px-3 py-2 '>
            <Key className='w-5 h-5' />
            <UserPassword />
          </div>
        </li>
        <li>
          <Link
            to='/'
            onClick={handleLogout}
            className='flex items-center gap-4 px-3 py-2 rounded-lg'
          >
            <LogOut className='w-5 h-5' />
            {t('userSettings:logout')}
          </Link>
        </li>
        <li>
          <div className='flex items-center gap-4 rounded-lg px-3 py-2 '>
            <Trash2 className='w-5 h-5' />
            <UserDelete />
          </div>
        </li>
      </ul>
    </div>
  );
};

export default UserSettings;
