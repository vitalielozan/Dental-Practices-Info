import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function CustomInput({ label, type, id, ...inputProps }) {
  const { t } = useTranslation('auth');
  const generatedId = useId();
  const inputId = id || generatedId;
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';

  return (
    <div>
      <label className='df-input-label' htmlFor={inputId}>{label}</label>
      <div className='input-box df-input-box'>
        <input {...inputProps} id={inputId} type={isPassword && visible ? 'text' : type} />
        {isPassword && (
          <button type='button' className='df-icon-button' disabled={inputProps.disabled}
            aria-label={t(visible ? 'hidePassword' : 'showPassword')} aria-controls={inputId}
            onClick={() => setVisible((previous) => !previous)}>
            {visible ? <EyeOff size={20} aria-hidden='true' /> : <Eye size={20} aria-hidden='true' />}
          </button>
        )}
      </div>
    </div>
  );
}
