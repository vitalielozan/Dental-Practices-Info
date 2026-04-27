import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

function CustomInput({ value, onChange, placeholder, label, type }) {
  const [showPassword, setShowPassword] = useState(false);

  const toggleShowPassword = () => {
    setShowPassword(!showPassword);
  };
  return (
    <div>
      <label className='text-sm ms-2'>{label}</label>
      <div className='input-box'>
        <input
          type={
            type === 'password' ? (showPassword ? 'text' : 'password') : type
          }
          placeholder={placeholder}
          className='w-full bg-transparent outline-none'
          value={value}
          onChange={(e) => onChange(e)}
        />
        {type === 'password' && (
          <>
            {showPassword ? (
              <Eye
                size={22}
                className='cursor-pointer text-indigo-500'
                onClick={() => toggleShowPassword()}
              />
            ) : (
              <EyeOff
                size={22}
                className='cursor-pointer text-gray-500'
                onClick={() => toggleShowPassword()}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default CustomInput;
