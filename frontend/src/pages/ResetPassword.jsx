import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CustomInput from '@/components/CustomInput.jsx';
import axiosInstance from '@/services/axiosInstance.js';
import { API_PATHS } from '@/services/apiPaths.js';
import AuthLayout from '@/layouts/AuthLayout.jsx';

function ResetPassword() {
  const { t } = useTranslation(['auth', 'header']);
  const navigate = useNavigate();
  const location = useLocation();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);

  const resetToken = new URLSearchParams(location.search).get('token');

  if (!resetToken) {
    return (
      <AuthLayout>
        <div className='flex mt-20 flex-col justify-center md:w-1/2'>
          <h3 className='text-2xl font-semibold'>{t('auth:error')}</h3>
          <p className='mb-6 mt-2 text-sm text-red-500'>
            {t('auth:invalidResetToken')}
          </p>
          <Link className='btn btn-neutral' to='/forgot-password'>
            {t('auth:goBack')}
          </Link>
        </div>
      </AuthLayout>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError(t('auth:passwordsDoNotMatch'));
      return;
    }

    if (newPassword.length < 8) {
      setError(t('auth:passwordTooShort'));
      return;
    }

    setLoading(true);
    try {
      const response = await axiosInstance.post(API_PATHS.AUTH.RESET_PASSWORD, {
        resetToken,
        newPassword,
      });
      setSuccess(response.data.message);
      setError(null);

      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (error) {
      setError(error.response?.status === 503
        ? t('auth:resetUnavailable')
        : error.response?.data?.message || t('auth:errorSomethingWrong'));
      setSuccess(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className='flex mt-20 flex-col justify-center md:w-1/2'>
        <h3 className='text-2xl font-semibold'>{t('auth:resetPassword')}</h3>
        <p className='mb-6 mt-2 text-sm'>{t('auth:enterNewPassword')}</p>

        <form onSubmit={handleSubmit}>
          <CustomInput
            value={newPassword}
            onChange={({ target }) => setNewPassword(target.value)}
            label={t('auth:newPassword')}
            placeholder={t('auth:placeholderPassword')}
            type='password'
            autoComplete='off'
            required
          />
          <CustomInput
            value={confirmPassword}
            onChange={({ target }) => setConfirmPassword(target.value)}
            label={t('auth:confirmPassword')}
            placeholder={t('auth:placeholderPassword')}
            type='password'
            autoComplete='off'
            required
          />
          {error && <p className='pb-2.5 text-xs text-red-500'>{error}</p>}
          {success && (
            <p className='pb-2.5 text-xs text-green-500'>{success}</p>
          )}
          <button
            type='submit'
            title={t('auth:resetPassword')}
            className='btn btn-neutral'
            disabled={loading}
          >
            {loading ? t('common:loading') : t('auth:resetPassword')}
          </button>
          <p className='mt-3 text-sm'>
            {t('auth:rememberPassword')}
            <Link className='font-medium text-blue-600 underline' to='/login'>
              {t('header:login')}
            </Link>
          </p>
        </form>
      </div>
    </AuthLayout>
  );
}

export default ResetPassword;
