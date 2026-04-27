import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { setQuery } from '@/state/searchSlice.js';
import { useDispatch } from 'react-redux';

const SearchBar = () => {
  const { t } = useTranslation('searchBar');
  const [localQuery, setLocalQuery] = useState('');
  const dispatch = useDispatch();

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      dispatch(setQuery(localQuery));
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [dispatch, localQuery]);

  return (
    <section className='flex justify-center'>
      <form className='w-full max-w-md p-4'>
        <label
          htmlFor='search'
          className='block text-lg text-center font-semibold mb-2'
        >
          {t('label')}
        </label>
        <input
          id='search'
          type='text'
          placeholder={t('placeholder')}
          className='input input-lg w-full p-3 '
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
        />
      </form>
    </section>
  );
};

export default SearchBar;
