import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import ProfilePhotoSelector from './ProfilePhotoSelector.jsx';
import uploadImage, { imageUploadError } from '@/services/uploadImage.js';
import { setProfileImage } from '@/state/usersSlice.js';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { X } from 'lucide-react';

const UserImage = () => {
  const { t } = useTranslation(['userAccount', 'header']);
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const [profilePic, setProfilePic] = useState(null);
  const [error, setError] = useState(null);
  const dispatch = useDispatch();

  const close = () => {
    if (loading) return;
    setProfilePic(null);
    setError(null);
    setShow(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!profilePic || loading) return;
    setLoading(true);
    setError(null);
    try {
      const { user } = await uploadImage(profilePic);
      dispatch(setProfileImage(user));
      setProfilePic(null);
      setShow(false);
    } catch (uploadError) {
      setError(imageUploadError(uploadError, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type='button' className='font-medium text-base-content cursor-pointer leading-6'
        onClick={() => setShow(true)}
      >
        {t('editImage')}
      </button>

      <Dialog open={show} onClose={close} className='relative z-50'>
        <DialogBackdrop
          transition
          className='fixed inset-0 bg-gray-900/50 transition-opacity data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in'
        />

        <div className='fixed inset-0 z-10 w-full overflow-y-auto'>
          <div className='flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0'>
            <DialogPanel
              transition
              className='relative transform overflow-hidden rounded-box bg-base-100 text-base-content text-left shadow-xl outline -outline-offset-1 outline-white/10 transition-all data-closed:translate-y-4 data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in sm:my-8 sm:w-full sm:max-w-lg data-closed:sm:translate-y-0 data-closed:sm:scale-95'
            >
              <button type='button' aria-label={t('header:close')}
                onClick={close}
                className='df-icon-button absolute right-3 top-3 z-50'>
                <X size={21} aria-hidden='true' />
              </button>
              <div className='bg-base-100 px-4 pt-5 pb-4 sm:p-6 sm:pb-4'>
                <div className='mt-2'>
                  <DialogTitle as='h3' className='font-bold text-lg mb-4 pr-11'>
                    {t('editProfileImage')}
                  </DialogTitle>
                  <form onSubmit={handleSubmit} className='space-y-4'>
                    <ProfilePhotoSelector
                      image={profilePic}
                      setImage={setProfilePic}
                    />
                    {error && <p role='alert' className='text-sm'>{error}</p>}
                    <button
                      type='submit'
                      disabled={loading || !profilePic}
                      className='btn btn-primary w-full'
                    >
                      {loading ? t('uploading') : t('uploadImage')}
                    </button>
                  </form>
                </div>
              </div>
            </DialogPanel>
          </div>
        </div>
      </Dialog>
    </div>
  );
};

export default UserImage;
