import React, { useState } from 'react';
import CustomInput from '@/components/CustomInput.jsx';
import CustomSelect from '@/components/CustomSelect.jsx';
import { Link, useNavigate } from 'react-router-dom';
import { validateEmail, validatePassword } from '@/services/helper.js';
import axiosInstance from '@/services/axiosInstance.js';
import { API_PATHS } from '@/services/apiPaths.js';
import AuthLayout from '@/layouts/AuthLayout.jsx';
import { useTranslation } from 'react-i18next';
import { setLogin, setLogout, updateProfileImageThunk } from '@/state/usersSlice.js';
import ProfilePhotoSelector from '@/components/users/ProfilePhotoSelector.jsx';
import uploadImage from '@/services/uploadImage.js';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';

function SignUp() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { t } = useTranslation(['auth', 'signup', 'userAccount', 'header']);
  const [profilePic, setProfilePic] = useState(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('dentist');
  const [error, setError] = useState(null);

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!fullName) {
      setError(t('signup:errorEnterName'));
      return;
    }
    if (!validateEmail(email)) {
      setError(t('signup:errorValidEmail'));
      return;
    }
    if (!validatePassword(password)) {
      setError(t('signup:errorPasswordRequirements'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('signup:errorPasswordsNotMatch'));
      return;
    }
    setError(null);
    try {
      const response = await axiosInstance.post(API_PATHS.AUTH.REGISTER, {
        fullName,
        email,
        password,
        role,
      });
      const { token, user } = response.data;
      if (token) {
        dispatch(setLogin({ user, token }));
        if (profilePic) {
          try {
            const image = await uploadImage(profilePic);
            if (image.imageUrl) {
              await dispatch(updateProfileImageThunk({
                userId: user._id,
                profileImageUrl: image.imageUrl,
              })).unwrap();
            }
          } catch {
            toast.warning(t('signup:imageUploadFailed'));
          }
        }
        dispatch(setLogout());
        setFullName('');
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setProfilePic(null);
        setError(null);
        navigate('/login');
      }
    } catch (error) {
      setError(
        error.response?.data?.message || t('signup:errorSomethingWrong'),
      );
    }
  };

  return (
    <AuthLayout>
      <div className='flex h-auto flex-col justify-center w-full'>
        <h3 className='text-2xl font-semibold mb-4'>
          {t('auth:createAccount')}
        </h3>
        <form onSubmit={handleSignUp}>
          <ProfilePhotoSelector image={profilePic} setImage={setProfilePic} />
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            <CustomInput
              value={fullName}
              onChange={({ target }) => setFullName(target.value)}
              label={t('signup:fullName')}
              placeholder={t('signup:yourName')}
              type='text'
              autoComplete='off'
            />
            <CustomInput
              value={email}
              onChange={({ target }) => setEmail(target.value)}
              label={t('auth:emailAddress')}
              placeholder={t('auth:placeholderEmail')}
              type='email'
              autoComplete='off'
            />
            <div className='col-span-2'>
              <CustomSelect
                value={role}
                onChange={({ target }) => setRole(target.value)}
                label={t('signup:accountType')}
                options={[
                  { value: 'dentist', label: t('signup:dentist') },
                  { value: 'patient', label: t('signup:patient') },
                ]}
              />
            </div>
            <div className='col-span-2'>
              <CustomInput
                value={password}
                onChange={({ target }) => setPassword(target.value)}
                label={t('signup:password')}
                placeholder={t('userAccount:passwordPlaceholder')}
                type='password'
                autoComplete='off'
              />
            </div>
            <div className='col-span-2'>
              <CustomInput
                value={confirmPassword}
                onChange={({ target }) => setConfirmPassword(target.value)}
                label={t('signup:confirmPassword')}
                placeholder={t('signup:reenterPassword')}
                type='password'
                autoComplete='off'
              />
            </div>
          </div>
          {error && <p className='pb-2.5 text-xs text-red-500'>{error}</p>}
          <button
            type='submit'
            title={t('auth:signup')}
            className='btn btn-neutral'
          >
            {t('auth:signup')}
          </button>
          <p className='mt-3 text-sm'>
            {t('auth:alreadyHaveAccount')}
            <Link className='font-medium text-blue-600 underline' to='/login'>
              {t('header:login')}
            </Link>
          </p>
        </form>
      </div>
    </AuthLayout>
  );
}

export default SignUp;
