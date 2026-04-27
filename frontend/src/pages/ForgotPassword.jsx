import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CustomInput from '@/components/CustomInput.jsx';
import axiosInstance from '@/services/axiosInstance.js';
import { API_PATHS } from '@/services/apiPaths.js';
import AuthLayout from '@/layouts/AuthLayout.jsx';

function ForgotPassword() {
  const { t } = useTranslation(['auth', 'header']);
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axiosInstance.post(
        API_PATHS.AUTH.FORGOT_PASSWORD,
        { email },
      );
      setSuccess(response.data.message);
      setError(null);

      setTimeout(() => {
        navigate('/reset-password', {
          state: {
            resetToken: response.data.resetToken,
            userId: response.data.userId,
          },
        });
      }, 2000);
    } catch (error) {
      setError(error.response?.data?.message || t('auth:errorSomethingWrong'));
      setSuccess(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className='flex mt-20 flex-col justify-center md:w-1/2'>
        <h3 className='text-2xl font-semibold'>{t('auth:forgotPassword')}</h3>
        <p className='mb-6 mt-2 text-sm'>{t('auth:enterEmailReset')}</p>

        <form onSubmit={handleSubmit}>
          <CustomInput
            value={email}
            onChange={({ target }) => setEmail(target.value)}
            label={t('auth:emailAddress')}
            placeholder={t('auth:placeholderEmail')}
            type='email'
            autoComplete='off'
            required
          />
          {error && <p className='pb-2.5 text-xs text-red-500'>{error}</p>}
          {success && (
            <p className='pb-2.5 text-xs text-green-500'>{success}</p>
          )}
          <button
            type='submit'
            title={t('auth:sendResetLink')}
            className='btn btn-neutral'
            disabled={loading}
          >
            {loading ? t('common:loading') : t('auth:sendResetLink')}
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

export default ForgotPassword;
