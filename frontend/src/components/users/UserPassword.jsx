import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify/unstyled';
import CustomInput from '@/components/CustomInput.jsx';
import Feedback from '@/components/Feedback.jsx';
import { validatePassword } from '@/services/helper.js';
import { editUserFromApi } from '@/services/apiUsers.js';
import AccountDialog from './AccountDialog.jsx';

export default function UserPassword({ className = 'font-medium cursor-pointer' }) {
  const { t } = useTranslation(['userAccount', 'auth', 'common']);
  const userId = useSelector((state) => state.users.currentUser?._id);
  const [open, setOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  function close() {
    if (busy) return;
    setOldPassword('');
    setNewPassword('');
    setConfirmation('');
    setError(null);
    setOpen(false);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || !userId) return;
    if (!validatePassword(newPassword)) return setError('passwordRequirements');
    if (new TextEncoder().encode(newPassword).length > 72) return setError('auth:passwordTooLong');
    if (newPassword !== confirmation) return setError('passwordsDoNotMatch');
    setError(null);
    setBusy(true);
    try {
      await editUserFromApi(userId, oldPassword, newPassword);
      toast.success(t('auth:passwordChangedSignIn'));
      setOpen(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmation('');
    } catch {
      setError('somethingWrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type='button' className={className} onClick={() => setOpen(true)}>{t('changePassword')}</button>
      {open && <AccountDialog open={open} onClose={close} title={t('changePassword')}>
        <form onSubmit={submit} className='space-y-3'>
          <CustomInput value={oldPassword} onChange={(event) => setOldPassword(event.target.value)} label={t('currentPassword')}
            type='password' autoComplete='current-password' disabled={busy} required />
          <CustomInput value={newPassword} onChange={(event) => setNewPassword(event.target.value)} label={t('newPassword')}
            type='password' autoComplete='new-password' disabled={busy} required />
          <CustomInput value={confirmation} onChange={(event) => setConfirmation(event.target.value)} label={t('confirmPassword')}
            type='password' autoComplete='new-password' disabled={busy} required />
          {error && <Feedback tone='error'>{t(error)}</Feedback>}
          <button type='submit' className='btn btn-primary w-full' disabled={busy}>{t(busy ? 'common:loading' : 'confirm')}</button>
        </form>
      </AccountDialog>}
    </>
  );
}
