import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react';
import { deleteUserFromApi } from '@/services/apiUsers.js';
import { AlertTriangle, X } from 'lucide-react';

const UserDelete = () => {
  const { t } = useTranslation(['userAccount', 'header']);
  const currentUser = useSelector((state) => state.users.currentUser);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleUserDelete = async (userId) => {
    if (!userId) {
      console.warn('delete called without userId');
      toast.error(t('userDeletedError'));
      return;
    }

    try {
      await deleteUserFromApi(userId);
      toast.success(t('userDeletedSuccess'));
      navigate('/');
    } catch (error) {
      toast.error(t(error.response?.data?.code === 'ACTIVE_PRACTICES' ? 'archivePracticesBeforeDeletion' : 'userDeletedError'));
    }
  };

  return (
    <div>
      <button
        onClick={() => setOpen(true)}
        type='button' className='font-medium text-base-content leading-6'
      >
        {t('deleteAccount')}
      </button>
      <Dialog open={open} onClose={setOpen} className='relative z-50'>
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
                onClick={() => setOpen(false)}
                className='df-icon-button absolute right-3 top-3 z-50'>
                <X size={21} aria-hidden='true' />
              </button>
              <div className='bg-base-100 px-4 pt-5 pb-4 sm:p-6 sm:pb-4'>
                <div className='sm:flex sm:items-start'>
                  <div className='mx-auto flex size-12 shrink-0 items-center justify-center rounded-full bg-red-500/10 sm:mx-0 sm:size-10'>
                    <AlertTriangle
                      aria-hidden='true'
                      className='size-6 text-red-400'
                    />
                  </div>
                  <div className='mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left'>
                    <DialogTitle
                      as='h3'
                      className='text-base font-semibold text-base-content'
                    >
                      {t('deleteAccount')}
                    </DialogTitle>
                    <div className='mt-2'>
                      <p className='text-sm text-base-content'>
                        {t('deleteWarning')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className='bg-base-200 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6'>
                <button
                  type='button'
                  onClick={() => handleUserDelete(currentUser?._id)}
                  disabled={!currentUser?._id}
                  className=' btn btn-outline btn-error  w-full'
                >
                  {t('deleteAccount')}
                </button>
              </div>
            </DialogPanel>
          </div>
        </div>
      </Dialog>
    </div>
  );
};

export default UserDelete;
