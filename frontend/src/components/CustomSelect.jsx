import { useId } from 'react';

export default function CustomSelect({ value, onChange, placeholder, label, options, disabled }) {
  const id = useId();

  return (
    <label htmlFor={id} className='df-field'>
      <span>{label}</span>
      <select id={id} value={value} onChange={onChange} disabled={disabled}>
        {placeholder && <option value=''>{placeholder}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
