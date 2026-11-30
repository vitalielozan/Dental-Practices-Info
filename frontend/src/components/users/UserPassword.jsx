import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import CustomInput from '../CustomInput.jsx';
import { validatePassword } from '@/services/helper.js';
import { editUserFromApi } from '@/services/apiUsers.js';
import { toast } from 'react-toastify';
import { Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react';

const UserSetings = () => {
  const { t } = useTranslation(['userAccount', 'auth']);
  const [open, setOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPssword] = useState('');
  const [error, setError] = useState(null);
  const currentUser = useSelector((state) => state.users.currentUser);
  const userId = currentUser?._id;

  const handleUserEdit = async (e) => {
    e.preventDefault();
    try {
      if (!validatePassword(newPassword)) {
        setError(t('passwordRequirements'));
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setError(t('passwordsDoNotMatch'));
        return;
      }
      setError(null);
      await editUserFromApi(userId, oldPassword, newPassword);
      toast.success(t('auth:passwordChangedSignIn'));
      setOldPassword('');
      setNewPassword('');
      setConfirmNewPssword('');
      setOpen(false);
    } catch {
      setError(t('somethingWrong'));
    }
  };

  return (
    <div>
      <button
        onClick={() => setOpen(true)}
        className='font-medium text-base-content cursor-pointer leading-6'
      >
        {t('changePassword')}
      </button>
      <Dialog open={open} onClose={setOpen} className='relative z-50'>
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
                onClick={() => setOpen(false)}
                className='absolute right-3 top-3 z-50'
              >
                <X size={26} />
              </div>
              <div className='bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4'>
                <div className='mt-2'>
                  <h3 className='mt-3 text-2xl font-semibold'>
                    {t('changePassword')}
                  </h3>
                  <form onSubmit={handleUserEdit}>
                    <CustomInput
                      value={oldPassword}
                      onChange={({ target }) => setOldPassword(target.value)}
                      label={t('currentPassword')}
                      placeholder={t('passwordPlaceholder')}
                      type='password'
                      autoComplete='off'
                    />
                    <CustomInput
                      value={newPassword}
                      onChange={({ target }) => setNewPassword(target.value)}
                      label={t('newPassword')}
                      placeholder={t('passwordPlaceholder')}
                      type='password'
                      autoComplete='off'
                    />
                    <CustomInput
                      value={confirmNewPassword}
                      onChange={({ target }) =>
                        setConfirmNewPssword(target.value)
                      }
                      label={t('confirmPassword')}
                      placeholder={t('passwordPlaceholder')}
                      type='password'
                      autoComplete='off'
                    />

                    {error && (
                      <p className='pb-2.5 text-xs text-red-500'>{error}</p>
                    )}

                    <button
                      type='submit'
                      className='btn btn-outline btn-success w-full'
                    >
                      {t('confirm')}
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

export default UserSetings;
