import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';

export default function SearchBar({ filters = false }) {
  const { t } = useTranslation('searchBar');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const fields = filters ? ['q', 'city', 'zip', 'service'] : ['q'];

  function search(event) {
    event.preventDefault();
    const next = new URLSearchParams();
    for (const [name, raw] of new FormData(event.currentTarget)) {
      const value = raw.trim();
      if (value && !(name === 'sort' && value === 'newest')) next.set(name, value);
    }
    navigate({ pathname: '/praxen', search: next.toString() });
  }

  return (
    <section className='container mx-auto px-4 py-4'>
      <form key={params.toString()} onSubmit={search} className='flex flex-wrap gap-3 justify-center items-end'>
        {fields.map((name) => (
          <label key={name} className='flex flex-col gap-1'>
            <span>{t(name === 'q' ? 'label' : name)}</span>
            <input name={name} type='text' maxLength={name === 'zip' ? 5 : 100}
              inputMode={name === 'zip' ? 'numeric' : undefined} pattern={name === 'zip' ? '[0-9]{1,5}' : undefined}
              className='input' defaultValue={filters ? params.get(name) || '' : ''} />
          </label>
        ))}
        {filters && <label className='flex flex-col gap-1'>
          <span>{t('sort')}</span>
          <select name='sort' className='select' defaultValue={params.get('sort') || 'newest'}>
            <option value='newest'>{t('newest')}</option>
            <option value='name'>{t('name')}</option>
          </select>
        </label>}
        <button type='submit' className='btn btn-primary'>{t('submit')}</button>
      </form>
    </section>
  );
}
