import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { setLogin } from '@/state/usersSlice.js';
import CustomInput from '@/components/CustomInput.jsx';
import axiosInstance from '@/services/axiosInstance.js';
import { API_PATHS } from '@/services/apiPaths.js';
import AuthLayout from '@/layouts/AuthLayout.jsx';

function LogIn() {
  const dispatch = useDispatch();
  const { t } = useTranslation(['auth', 'header']);
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axiosInstance.post(API_PATHS.AUTH.LOGIN, {
        email,
        password,
      });
      const { token, user } = response.data;
      if (token) {
        dispatch(setLogin({ user, token }));
        localStorage.setItem('token', token);
        setEmail('');
        setPassword('');
        setError(null);

        if (user.role === 'dentist') {
          navigate('/dentist-dashboard');
        } else {
          navigate('/patient-home');
        }
      }
    } catch (error) {
      setError(error.response?.data?.message || t('auth:errorSomethingWrong'));
    }
  };

  return (
    <AuthLayout>
      <div className='flex flex-col justify-center w-full'>
        <h3 className='text-2xl font-semibold'>{t('auth:welcomeBack')}</h3>
        <p className='mb-6 mt-2 text-sm'>{t('auth:enterCredentials')}</p>

        <form onSubmit={handleLogin}>
          <CustomInput
            value={email}
            onChange={({ target }) => setEmail(target.value)}
            label={t('auth:emailAddress')}
            placeholder={t('auth:placeholderEmail')}
            type='text'
            autoComplete='off'
          />
          <CustomInput
            value={password}
            onChange={({ target }) => setPassword(target.value)}
            label={t('auth:password')}
            placeholder={t('auth:placeholderPassword')}
            type='password'
            autoComplete='off'
          />
          {error && <p className='pb-2.5 text-xs text-red-500'>{error}</p>}
          <button type='submit' title='Login' className='btn btn-neutral'>
            {t('header:login')}
          </button>
          <p className='mt-3 text-sm'>
            {t('auth:alreadyHaveAccount')}
            <Link className='font-medium text-blue-600 underline' to='/signup'>
              {t('auth:register')}
            </Link>
          </p>
          <p className='mt-2 text-sm'>
            <Link
              className='font-medium text-blue-600 underline'
              to='/forgot-password'
            >
              {t('auth:forgotPassword')}
            </Link>
          </p>
        </form>
      </div>
    </AuthLayout>
  );
}

export default LogIn;
