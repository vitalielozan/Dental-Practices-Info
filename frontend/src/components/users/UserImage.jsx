import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import ProfilePhotoSelector from './ProfilePhotoSelector.jsx';
import uploadImage from '@/services/uploadImage.js';
import { updateProfileImageThunk } from '@/state/usersSlice.js';
import { Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react';
import { X } from 'lucide-react';

const UserImage = () => {
  const { t } = useTranslation('userAccount');
  const currentUser = useSelector((state) => state.users.currentUser);
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const [profilePic, setProfilePic] = useState(null);
  const dispatch = useDispatch();
  const userId = currentUser?._id;

  const handleSubmit = async (e) => {
    e.preventDefault();
    let profileImageUrl = '';
    setLoading(true);
    try {
      if (profilePic) {
        const imgUploadRes = await uploadImage(profilePic);
        profileImageUrl = imgUploadRes.imageUrl || '';
      }
      if (profileImageUrl) {
        await dispatch(updateProfileImageThunk({ userId, profileImageUrl })).unwrap();
        setProfilePic(null);
        setShow(false);
      }
    } catch (error) {
      console.error('Something went wrong', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        className='font-medium text-base-content cursor-pointer leading-6'
        onClick={() => setShow(true)}
      >
        {t('editImage')}
      </button>

      <Dialog open={show} onClose={setShow} className='relative z-50'>
        <DialogBackdrop
          transition
          className='fixed inset-0 bg-gray-900/50 transition-opacity data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in'
        />

        <div className='fixed inset-0 z-10 w-screen overflow-y-auto'>
          <div className='flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0'>
            <DialogPanel
              transition
              className='relative transform overflow-hidden rounded-lg bg-gray-800 text-left shadow-xl outline -outline-offset-1 outline-white/10 transition-all data-closed:translate-y-4 data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in sm:my-8 sm:w-full sm:max-w-lg data-closed:sm:translate-y-0 data-closed:sm:scale-95'
            >
              <div
                onClick={() => setShow(false)}
                className='absolute right-3 top-3 z-50'
              >
                <X size={26} />
              </div>
              <div className='bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4'>
                <div className='mt-2'>
                  <h3 className='font-bold text-lg mb-4'>
                    {t('editProfileImage')}
                  </h3>
                  <form onSubmit={handleSubmit} className='space-y-4'>
                    <ProfilePhotoSelector
                      image={profilePic}
                      setImage={setProfilePic}
                    />
                    <button
                      type='submit'
                      className='btn btn-outline btn-success w-full'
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
