import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export default function ConfirmAction({ title, description, action, confirm, dismiss, danger = false }) {
  const { t } = useTranslation('dashboard');
  const modal = useRef(null);
  const titleId = useId();
  const textId = useId();

  useEffect(() => {
    if (!modal.current.open) modal.current.showModal();
  }, []);

  function close(event) {
    event.preventDefault();
    modal.current.close();
    dismiss();
  }

  return (
    <dialog ref={modal} className='df-dialog dash-confirm' aria-labelledby={titleId} aria-describedby={textId}
      onCancel={close}>
      <h2 id={titleId}>{title}</h2>
      <p id={textId} className='df-muted'>{description}</p>
      <div className='dash-actions'>
        <form method='dialog' onSubmit={close}>
          <button type='submit' className='btn'>{t('keepCurrent')}</button>
        </form>
        <button type='button' className={danger ? 'btn btn-error' : 'btn btn-primary'} onClick={() => {
          modal.current.close();
          confirm();
        }}>{action}</button>
      </div>
    </dialog>
  );
}
