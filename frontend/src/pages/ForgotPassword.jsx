import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CustomInput from '@/components/CustomInput.jsx';
import Feedback from '@/components/Feedback.jsx';
import axiosInstance from '@/services/axiosInstance.js';
import { API_PATHS } from '@/services/apiPaths.js';
import AuthLayout from '@/layouts/AuthLayout.jsx';

export default function ForgotPassword() {
  const { t, i18n } = useTranslation(['auth', 'header', 'common']);
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);
    try {
      await axiosInstance.post(
        API_PATHS.AUTH.FORGOT_PASSWORD,
        { email: email.trim(), locale: i18n.resolvedLanguage?.split('-')[0] === 'de' ? 'de' : 'en' },
      );
      setSuccess(true);
    } catch (failure) {
      const status = failure.response?.status;
      setError(status === 429 ? 'resetRateLimited' : status === 503 ? 'resetUnavailable' : 'errorSomethingWrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h1>{t('forgotPassword')}</h1>
      <p className='df-auth-intro'>{t('enterEmailReset')}</p>
      <form onSubmit={submit}>
        <CustomInput value={email} onChange={({ target }) => setEmail(target.value)} label={t('emailAddress')}
          type='email' autoComplete='email' maxLength={254} required />
        {error && <Feedback tone='error'>{t(error)}</Feedback>}
        {success && <Feedback tone='success'>{t('resetRequestReceived')}</Feedback>}
        <button type='submit' className='btn btn-primary df-auth-submit' disabled={loading}>
          {t(loading ? 'common:loading' : 'sendResetLink')}
        </button>
      </form>
      <p className='mt-4'>{t('rememberPassword')} <Link className='df-link' to='/login'>{t('header:login')}</Link></p>
    </AuthLayout>
  );
}
