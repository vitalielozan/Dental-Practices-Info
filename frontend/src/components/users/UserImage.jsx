import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify/unstyled';
import uploadImage, { imageUploadError } from '@/services/uploadImage.js';
import { setProfileImage } from '@/state/usersSlice.js';
import Feedback from '@/components/Feedback.jsx';
import AccountDialog from './AccountDialog.jsx';
import ProfilePhotoSelector from './ProfilePhotoSelector.jsx';

export default function UserImage({ className = 'font-medium cursor-pointer' }) {
  const { t } = useTranslation(['userAccount', 'dashboard']);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState(null);
  const dispatch = useDispatch();

  function close() {
    if (loading) return;
    setPhoto(null);
    setError(null);
    setOpen(false);
  }

  async function submit(event) {
    event.preventDefault();
    if (!photo || loading) return;
    setLoading(true);
    setError(null);
    try {
      const { user } = await uploadImage(photo);
      dispatch(setProfileImage(user));
      toast.success(t('dashboard:profileImageUpdated'));
      setPhoto(null);
      setOpen(false);
    } catch (failure) {
      setError(imageUploadError(failure, t));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button type='button' className={className} onClick={() => setOpen(true)}>{t('editImage')}</button>
      {open && <AccountDialog open={open} onClose={close} title={t('editProfileImage')}>
        <form onSubmit={submit} className='space-y-4'>
          <ProfilePhotoSelector image={photo} setImage={setPhoto} disabled={loading} />
          {error && <Feedback tone='error'>{error}</Feedback>}
          <button type='submit' className='btn btn-primary w-full' disabled={loading || !photo}>
            {t(loading ? 'uploading' : 'uploadImage')}
          </button>
        </form>
      </AccountDialog>}
    </>
  );
}
