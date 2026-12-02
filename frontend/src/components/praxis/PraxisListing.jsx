import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { searchPractices } from '@/services/apiPraxen.js';
import usePracticeFavorites from '@/services/usePracticeFavorites.js';
import SectionHeading from '@/components/SectionHeading.jsx';
import Feedback from '@/components/Feedback.jsx';
import PraxisCard from './PraxisCard.jsx';

export default function PraxisListing({ isHome = false }) {
  const [params, setParams] = useSearchParams();
  const query = isHome ? 'limit=3' : params.toString();
  const favorites = usePracticeFavorites();

  function goTo(page) {
    const next = new URLSearchParams(params);
    next.set('page', String(page));
    setParams(next);
    document.getElementById('practice-results')?.focus();
  }

  return (
    <div id={isHome ? undefined : 'practice-results'} tabIndex={isHome ? undefined : -1}>
      <PracticeResults key={query} query={query} isHome={isHome} goTo={goTo} favorites={favorites} />
    </div>
  );
}

function PracticeResults({ query, isHome, goTo, favorites }) {
  const { t, i18n } = useTranslation(['searchBar', 'praxis']);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    searchPractices(new URLSearchParams(query), controller.signal).then((response) => {
      if (!controller.signal.aborted) setResults(response);
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.response?.status === 400 ? 'invalid' : 'error');
    });
    return () => controller.abort();
  }, [query, retry]);

  return (
    <section aria-label={t(isHome ? 'recent' : 'resultsHeading')}>
      <SectionHeading title={t(isHome ? 'recent' : 'resultsHeading')} description={isHome ? t('recentDescription') : undefined} />
      {favorites.ids === null && <Feedback tone='error'>{t('praxis:favoritesUnavailable')}</Feedback>}
      {error ? (
        <Feedback tone='error'>
          <p>{t(error)}</p>
          {error === 'error' && <button className='btn mt-2' type='button' onClick={() => {
            setError('');
            setRetry((value) => value + 1);
          }}>{t('retry')}</button>}
        </Feedback>
      ) : results === null ? (
        <div role='status' aria-label={t('loading')} className='df-practice-grid mt-4'>
          {[1, 2, 3].map((item) => (
            <div className='df-practice-card' aria-hidden='true' key={item}>
              <span className='df-skeleton df-skeleton--media' />
              <div className='df-practice-card-content'><span className='df-skeleton w-2/3' /><span className='df-skeleton w-1/2' /></div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {!isHome && <p className='df-results-count' role='status'>{t('count', {
            count: results.total, total: results.total.toLocaleString(i18n.resolvedLanguage),
          })}</p>}
          {results.items.length ? (
            <div className={`df-practice-grid ${isHome ? 'mt-5' : ''}`}>
              {results.items.map((praxis) => <PraxisCard praxis={praxis} key={praxis._id} favorites={favorites} />)}
            </div>
          ) : (
            <div className='df-panel df-empty mt-4'>
              <Search size={27} aria-hidden='true' />
              <p>{t(isHome ? 'noRecent' : 'empty')}</p>
              {!isHome && query && <Link to='/praxen' className='btn mt-3'>{t('clear')}</Link>}
            </div>
          )}
          {!isHome && (results.totalPages > 1 || results.page > 1) && (
            <nav className='df-pagination' aria-label={t('pagination')}>
              <button type='button' className='btn' disabled={results.page <= 1}
                onClick={() => goTo(Math.max(1, Math.min(results.page - 1, results.totalPages)))}>{t('previous')}</button>
              <span>{t('page', { page: results.page, total: Math.max(1, results.totalPages) })}</span>
              <button type='button' className='btn' disabled={results.page >= Math.min(1000, results.totalPages)}
                onClick={() => goTo(results.page + 1)}>{t('next')}</button>
            </nav>
          )}
        </>
      )}
      {isHome && <Link to='/praxen' className='btn mt-5'>{t('allPractices')}</Link>}
    </section>
  );
}
