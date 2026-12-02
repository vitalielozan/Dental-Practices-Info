import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CustomInput from '@/components/CustomInput.jsx';
import Feedback from '@/components/Feedback.jsx';
import { startSession } from '@/services/axiosInstance.js';
import { API_PATHS } from '@/services/apiPaths.js';
import AuthLayout from '@/layouts/AuthLayout.jsx';

export default function LogIn() {
  const { t } = useTranslation(['auth', 'header', 'common']);
  const navigate = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await startSession(API_PATHS.AUTH.LOGIN, { email, password });
      const practiceId = state?.practiceId;
      if (user.role === 'patient' && typeof practiceId === 'string' && /^[a-f0-9]{24}$/i.test(practiceId)) {
        navigate(`/praxis/${practiceId}#practice-appointment`);
      } else {
        navigate(user.role === 'dentist' ? '/dentist-dashboard' : '/patient-home');
      }
    } catch (failure) {
      const status = failure.response?.status;
      setError(status === 401 ? 'invalidCredentials' : status === 429 ? 'resetRateLimited' : 'errorSomethingWrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h1>{t('welcomeBack')}</h1>
      <p className='df-auth-intro'>{t('enterCredentials')}</p>
      <form onSubmit={submit}>
        <CustomInput value={email} onChange={({ target }) => setEmail(target.value)} label={t('emailAddress')}
          type='email' autoComplete='username' maxLength={254} required />
        <CustomInput value={password} onChange={({ target }) => setPassword(target.value)} label={t('password')}
          type='password' autoComplete='current-password' required />
        <Link className='df-link inline-flex min-h-11 items-center justify-self-start' to='/forgot-password'>{t('forgotPassword')}</Link>
        {error && <Feedback tone='error'>{t(error)}</Feedback>}
        <button type='submit' className='btn btn-primary df-auth-submit' disabled={loading}>
          {t(loading ? 'common:loading' : 'header:login')}
        </button>
      </form>
      <p className='mt-4'>{t('needAccount')} <Link className='df-link' to='/signup'>{t('register')}</Link></p>
    </AuthLayout>
  );
}
