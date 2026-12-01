import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CustomInput from '@/components/CustomInput.jsx';
import axiosInstance from '@/services/axiosInstance.js';
import { API_PATHS } from '@/services/apiPaths.js';
import AuthLayout from '@/layouts/AuthLayout.jsx';

function ResetPassword() {
  const { t } = useTranslation(['auth', 'header', 'common']);
  const navigate = useNavigate();
  const { hash, search } = useLocation();
  const [resetToken, setResetToken] = useState(() => {
    const token = new URLSearchParams(hash.slice(1)).get('token');
    return /^[a-f0-9]{64}$/.test(token ?? '') ? token : null;
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (hash || search) navigate('/reset-password', { replace: true });
  }, [hash, search, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) return setError('auth:passwordsDoNotMatch');
    if (newPassword.length < 8) return setError('auth:passwordTooShort');
    if (new TextEncoder().encode(newPassword).length > 72) return setError('auth:passwordTooLong');

    setLoading(true);
    try {
      await axiosInstance.post(API_PATHS.AUTH.RESET_PASSWORD, { resetToken, newPassword }, { skipSessionRefresh: true });
      setSuccess(true);
      setResetToken(null);
      setNewPassword('');
      setConfirmPassword('');
    } catch (requestError) {
      const { status, data } = requestError.response ?? {};
      if (status === 400 && data?.code === 'INVALID_RESET_LINK') setResetToken(null);
      else if (status === 400) setError('auth:invalidNewPassword');
      else if (status === 429) setError('auth:resetRateLimited');
      else setError(status === 503 ? 'auth:resetUnavailable' : 'auth:errorSomethingWrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className='flex mt-20 flex-col justify-center md:w-1/2'>
        <h3 className='text-2xl font-semibold'>{t('auth:resetPassword')}</h3>
        {success ? (
          <>
            <p role='status' className='mb-6 mt-2 text-sm'>{t('auth:resetSucceeded')}</p>
            <Link className='btn btn-neutral' to='/login'>{t('header:login')}</Link>
          </>
        ) : resetToken ? (
          <>
            <p className='mb-6 mt-2 text-sm'>{t('auth:enterNewPassword')}</p>
            <form onSubmit={handleSubmit}>
              <CustomInput value={newPassword} onChange={({ target }) => setNewPassword(target.value)}
                label={t('auth:newPassword')} type='password' autoComplete='new-password' required />
              <CustomInput value={confirmPassword} onChange={({ target }) => setConfirmPassword(target.value)}
                label={t('auth:confirmPassword')} type='password' autoComplete='new-password' required />
              {error && <p role='alert' className='pb-2.5 text-xs text-red-500'>{t(error)}</p>}
              <button type='submit' className='btn btn-neutral' disabled={loading}>
                {loading ? t('common:loading') : t('auth:resetPassword')}
              </button>
            </form>
          </>
        ) : (
          <>
            <p role='alert' className='mb-6 mt-2 text-sm'>{t('auth:invalidResetToken')}</p>
            <Link className='btn btn-neutral' to='/forgot-password'>{t('auth:sendResetLink')}</Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
}

export default ResetPassword;
