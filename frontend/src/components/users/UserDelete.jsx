import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify/unstyled';
import { deleteUserFromApi } from '@/services/apiUsers.js';
import Feedback from '@/components/Feedback.jsx';
import AccountDialog from './AccountDialog.jsx';

export default function UserDelete({ className = 'font-medium cursor-pointer' }) {
  const { t } = useTranslation(['userAccount', 'common', 'dashboard']);
  const userId = useSelector((state) => state.users.currentUser?._id);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  function close() {
    if (busy) return;
    setOpen(false);
    setError(null);
  }

  async function remove() {
    if (busy || !userId) return;
    setBusy(true);
    setError(null);
    try {
      await deleteUserFromApi(userId);
      toast.success(t('userDeletedSuccess'));
      navigate('/');
    } catch (failure) {
      setError(failure.response?.data?.code === 'ACTIVE_PRACTICES' ? 'archivePracticesBeforeDeletion' : 'userDeletedError');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type='button' className={className} onClick={() => setOpen(true)}>{t('deleteAccount')}</button>
      {open && <AccountDialog open={open} onClose={close} title={t('deleteAccount')}>
        <p className='df-muted'>{t('deleteWarning')}</p>
        {error && <Feedback tone='error'>{t(error)}</Feedback>}
        <div className='mt-4 flex flex-wrap gap-2'>
          <button type='button' data-autofocus className='btn' disabled={busy} onClick={close}>{t('dashboard:keepCurrent')}</button>
          <button type='button' className='btn btn-error' disabled={busy || !userId} onClick={remove}>
            {t(busy ? 'common:loading' : 'deleteAccount')}
          </button>
        </div>
      </AccountDialog>}
    </>
  );
}
