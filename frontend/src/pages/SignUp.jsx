import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify/unstyled';
import CustomInput from '@/components/CustomInput.jsx';
import CustomSelect from '@/components/CustomSelect.jsx';
import Feedback from '@/components/Feedback.jsx';
import ProfilePhotoSelector from '@/components/users/ProfilePhotoSelector.jsx';
import { validateEmail, validatePassword } from '@/services/helper.js';
import { startSession } from '@/services/axiosInstance.js';
import { API_PATHS } from '@/services/apiPaths.js';
import uploadImage, { imageUploadError } from '@/services/uploadImage.js';
import { setProfileImage } from '@/state/usersSlice.js';
import AuthLayout from '@/layouts/AuthLayout.jsx';

export default function SignUp() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const { t } = useTranslation(['auth', 'signup', 'userAccount', 'header', 'common']);
  const [profilePic, setProfilePic] = useState(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState(params.get('role') === 'patient' ? 'patient' : 'dentist');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!fullName.trim()) return setError('signup:errorEnterName');
    if (!validateEmail(email.trim())) return setError('signup:errorValidEmail');
    if (!validatePassword(password)) return setError('signup:errorPasswordRequirements');
    if (new TextEncoder().encode(password).length > 72) return setError('auth:passwordTooLong');
    if (password !== confirmPassword) return setError('signup:errorPasswordsNotMatch');
    setError(null);
    setLoading(true);
    try {
      const user = await startSession(API_PATHS.AUTH.REGISTER, { fullName: fullName.trim(), email: email.trim(), password, role });
      if (profilePic) {
        try {
          const image = await uploadImage(profilePic);
          dispatch(setProfileImage(image.user));
        } catch (uploadError) {
          toast.warning(imageUploadError(uploadError, t));
        }
      }
      navigate(user.role === 'dentist' ? '/dentist-dashboard' : '/patient-home');
    } catch (failure) {
      setError(failure.response?.status === 429 ? 'auth:resetRateLimited' : 'signup:errorSomethingWrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h1>{t('createAccount')}</h1>
      <p className='df-auth-intro'>{t('accountIntro')}</p>
      <p className='df-muted mb-4'>{t('common:syntheticOnly')}</p>
      <form onSubmit={submit}>
        <CustomSelect value={role} onChange={({ target }) => setRole(target.value)}
          label={t('signup:accountType')} disabled={loading}
          options={[{ value: 'dentist', label: t('signup:dentist') }, { value: 'patient', label: t('signup:patient') }]} />
        <CustomInput value={fullName} onChange={({ target }) => setFullName(target.value)} label={t('signup:fullName')}
          type='text' autoComplete='name' required />
        <CustomInput value={email} onChange={({ target }) => setEmail(target.value)} label={t('emailAddress')}
          type='email' autoComplete='email' maxLength={254} required />
        <CustomInput value={password} onChange={({ target }) => setPassword(target.value)} label={t('signup:password')}
          type='password' autoComplete='new-password' aria-describedby='signup-password-help' required />
        <p id='signup-password-help' className='df-muted text-sm'>{t('passwordHelp')}</p>
        <CustomInput value={confirmPassword} onChange={({ target }) => setConfirmPassword(target.value)}
          label={t('signup:confirmPassword')} type='password' autoComplete='new-password' required />
        <details className='df-signup-photo'>
          <summary className='df-link flex min-h-11 items-center cursor-pointer'>{t('optionalPhoto')}</summary>
          <ProfilePhotoSelector image={profilePic} setImage={setProfilePic} />
        </details>
        {error && <Feedback tone='error'>{t(error)}</Feedback>}
        <button type='submit' className='btn btn-primary df-auth-submit' disabled={loading}>
          {t(loading ? 'common:loading' : 'signup')}
        </button>
      </form>
      <p className='mt-4'>{t('alreadyHaveAccount')} <Link className='df-link' to='/login'>{t('header:login')}</Link></p>
    </AuthLayout>
  );
}
