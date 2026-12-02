import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function AccountDialog({ open, onClose, title, children }) {
  const { t } = useTranslation('header');
  return (
    <Dialog open={open} onClose={onClose} className='fixed inset-0 z-50'>
      <DialogBackdrop className='fixed inset-0 bg-slate-950/60' />
      <div className='fixed inset-0 overflow-y-auto p-4'>
        <div className='flex min-h-full items-center justify-center'>
          <DialogPanel className='df-panel relative w-full max-w-lg text-base-content'>
            <button type='button' aria-label={t('close')} className='df-icon-button absolute right-3 top-3' onClick={onClose}>
              <X size={20} aria-hidden='true' />
            </button>
            <DialogTitle as='h2' className='mb-4 pr-11 text-xl font-bold'>{title}</DialogTitle>
            {children}
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
}
