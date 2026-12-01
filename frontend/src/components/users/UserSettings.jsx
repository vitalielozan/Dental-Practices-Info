import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import defaultAvatar from '@/assets/images/avatar.png';
import { useSelector } from 'react-redux';
import { logoutSession } from '@/services/axiosInstance.js';
import { fetchProfileImage } from '@/services/uploadImage.js';
import { toast } from 'react-toastify';
import UserAvatar from './UserAvatar.jsx';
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
} from 'lucide-react';

function PrivateProfileAvatar({ imageUrl, alt }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    const request = new AbortController();
    let objectUrl;
    fetchProfileImage(imageUrl, request.signal).then((image) => {
      if (!image || request.signal.aborted) return;
      objectUrl = URL.createObjectURL(image);
      setSrc(objectUrl);
    }).catch(() => {
      // The bundled avatar remains visible when this private image is unavailable.
    });
    return () => {
      request.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageUrl]);

  return <img src={src || defaultAvatar} alt={alt} onError={src ? () => setSrc(null) : undefined} />;
}

const UserSettings = ({ mobileOpen, setMobileOpen }) => {
  const { t } = useTranslation(['userSettings', 'auth']);
  const currentUser = useSelector((state) => state.users.currentUser);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logoutSession();
    } catch {
      toast.error(t('auth:logoutFailed'));
    } finally {
      setLoggingOut(false);
    }
  };

  const closeDropdown = () => {
    document.activeElement.blur();
  };

  return (
    <div
      className={`dropdown ${mobileOpen ? 'dropdown-start' : 'dropdown-end'}`}
    >
      <button
        type='button'
        aria-label={t('accountMenu')}
        className='btn btn-ghost btn-circle avatar'
      >
        {currentUser?.profileImageUrl ? (
          <div className='w-10 h-10 rounded-full'>
            <PrivateProfileAvatar
              key={currentUser.profileImageUrl}
              imageUrl={currentUser.profileImageUrl}
              alt={t('userSettings:profile')}
            />
          </div>
        ) : (
          <div className='flex flex-col items-center justify-center gap-3 p-3 mt-3 mb-3'>
            <UserAvatar
              fullName={currentUser?.fullName}
              width='w-10'
              height='h-10'
              style='text-xl'
            />
          </div>
        )}
      </button>
      <ul
        tabIndex='-1'
        className='menu menu-sm dropdown-content bg-base-100 transition-opacity rounded-box z-1 mt-3 w-64 p-2 shadow-lg'
      >
        <li className='px-3 py-2 border-b flex flex-col'>
          <h3 className='font-semibold'>
            {currentUser?.fullName || t('noName')}
          </h3>

          {currentUser?.role === 'patient' && (
            <span className='text-xs text-gray-500 wrap-break-word'>
              {currentUser?.email}
            </span>
          )}

          {currentUser?.role === 'dentist' && (
            <span className='text-xs text-gray-500'>
              {currentUser?.email}
            </span>
          )}
        </li>

        {currentUser?.role === 'dentist' ? (
          <>
            <li onClick={closeDropdown}>
              <Link
                to='/dentist-dashboard'
                className='flex items-center gap-4 px-3 py-2 rounded-lg'
                onClick={() => setMobileOpen && setMobileOpen(false)}
              >
                <LayoutDashboard className='w-5 h-5' />
                {t('userSettings:myPractices')}
              </Link>
            </li>
            <li onClick={closeDropdown}>
              <Link
                to='/add-praxis'
                className='flex items-center gap-4 px-3 py-2 rounded-lg'
                onClick={() => setMobileOpen && setMobileOpen(false)}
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
                onClick={() => setMobileOpen && setMobileOpen(false)}
              >
                <LayoutDashboard className='w-5 h-5' />
                {t('userSettings:myAccount')}
              </Link>
            </li>
            <li onClick={closeDropdown}>
              <Link
                to='/patient-appointments'
                className='flex items-center gap-4 px-3 py-2 rounded-lg'
                onClick={() => setMobileOpen && setMobileOpen(false)}
              >
                <Plus className='w-5 h-5' />
                {t('userSettings:myAppointments')}
              </Link>
            </li>
            <li onClick={closeDropdown}>
              <Link
                to='/patient-favorites'
                className='flex items-center gap-4 px-3 py-2 rounded-lg'
                onClick={() => setMobileOpen && setMobileOpen(false)}
              >
                <Plus className='w-5 h-5' />
                {t('userSettings:favorites')}
              </Link>
            </li>
          </>
        )}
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
