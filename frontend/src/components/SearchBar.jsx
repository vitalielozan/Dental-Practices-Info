import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';

export default function SearchBar({ filters = false }) {
  const { t } = useTranslation('searchBar');
  const [params] = useSearchParams();
  const navigate = useNavigate();

  function search(event) {
    event.preventDefault();
    const next = new URLSearchParams();
    for (const [name, raw] of new FormData(event.currentTarget)) {
      const value = raw.trim();
      if (!value || (name === 'sort' && value === 'newest')) continue;
      const parameter = name === 'location' ? (/^[0-9]{1,5}$/.test(value) ? 'zip' : 'city') : name;
      next.set(parameter, value);
    }
    navigate({ pathname: '/praxen', search: next.toString() });
  }

  return (
    <form key={params.toString()} onSubmit={search} role='search' aria-label={t('searchRegion')}
      className={filters ? 'df-search df-search--filters df-panel' : 'df-search df-search--hero'}>
      {filters ? (
        <>
          {['q', 'city', 'zip', 'service'].map((name) => (
            <label key={name} className='df-field'>
              <span>{t(name === 'q' ? 'label' : name)}</span>
              <input name={name} type='text' maxLength={name === 'zip' ? 5 : 100}
                inputMode={name === 'zip' ? 'numeric' : undefined} pattern={name === 'zip' ? '[0-9]{1,5}' : undefined}
                defaultValue={params.get(name) || ''} />
            </label>
          ))}
          <label className='df-field'>
            <span>{t('sort')}</span>
            <select name='sort' defaultValue={params.get('sort') || 'newest'}>
              <option value='newest'>{t('newest')}</option>
              <option value='name'>{t('name')}</option>
            </select>
          </label>
        </>
      ) : (
        <label className='df-field'>
          <span>{t('byLocation')}</span>
          <input name='location' type='text' maxLength={100} placeholder={t('locationExample')} />
        </label>
      )}
      <button type='submit' className='btn btn-primary'>
        <Search size={17} aria-hidden='true' />{t(filters ? 'submit' : 'findPractices')}
      </button>
    </form>
  );
}
