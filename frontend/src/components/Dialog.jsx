import { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export default function Dialog({ title, trigger, children }) {
  const { t } = useTranslation('header');
  const dialog = useRef(null);
  const titleId = useId();

  return (
    <>
      <button type='button' className='btn' onClick={() => dialog.current.showModal()}>{trigger}</button>
      <dialog ref={dialog} className='df-dialog' aria-labelledby={titleId}>
        <h2 id={titleId}>{title}</h2>
        {children}
        <form method='dialog' className='mt-4'>
          <button type='submit' className='btn'>{t('close')}</button>
        </form>
      </dialog>
    </>
  );
}
