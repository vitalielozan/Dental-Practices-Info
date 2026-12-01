import React, { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function CustomInput({ label, type, id, ...inputProps }) {
  const { t } = useTranslation('auth');
  const generatedId = useId();
  const inputId = id || generatedId;
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div>
      <label className='text-sm ms-2' htmlFor={inputId}>{label}</label>
      <div className='input-box'>
        <input
          {...inputProps}
          id={inputId}
          type={type === 'password' && showPassword ? 'text' : type}
          className='w-full bg-transparent outline-none'
        />
        {type === 'password' && (
          <button type='button' className='cursor-pointer text-current'
            aria-label={t(showPassword ? 'hidePassword' : 'showPassword')}
            aria-controls={inputId} onClick={() => setShowPassword((visible) => !visible)}>
            {showPassword ? <Eye size={22} /> : <EyeOff size={22} />}
          </button>
        )}
      </div>
    </div>
  );
}

export default CustomInput;
