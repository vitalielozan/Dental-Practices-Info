import React from 'react';

function CustomSelect({ value, onChange, placeholder, label, options, disabled }) {
  return (
    <div>
      <label className='text-sm ms-2'>{label}</label>
      <div className='input-box'>
        <select
          value={value}
          onChange={(e) => onChange(e)}
          disabled={disabled}
          className='w-full bg-transparent outline-none cursor-pointer'
        >
          {placeholder && <option value=''>{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default CustomSelect;
