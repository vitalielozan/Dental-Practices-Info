import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { searchPractices } from '@/services/apiPraxen.js';
import PraxisCard from './PraxisCard.jsx';

export default function PraxisListing({ isHome = false }) {
  const [params, setParams] = useSearchParams();
  const query = isHome ? 'limit=3' : params.toString();
  function goTo(page) {
    const next = new URLSearchParams(params);
    next.set('page', String(page));
    setParams(next);
  }
  return <PracticeResults key={query} query={query} isHome={isHome} goTo={goTo} />;
}

function PracticeResults({ query, isHome, goTo }) {
  const { t } = useTranslation(['praxisForm', 'searchBar']);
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
    <section className='container mx-auto px-4 py-8'>
      <h2 className='text-3xl font-bold mb-6 text-center'>{t(isHome ? 'praxisForm:currentOffers' : 'praxisForm:searchOffers')}</h2>
      {error ? <div role='alert' className='text-center'>
        <p>{t(`searchBar:${error}`)}</p>
        {error === 'error' && <button className='btn btn-sm mt-2' type='button' onClick={() => {
          setError('');
          setRetry((value) => value + 1);
        }}>{t('searchBar:retry')}</button>}
      </div> : results === null ? <p role='status' className='text-center'>{t('searchBar:loading')}</p> : (
        <>
          {results.items.length ? <div className='grid gap-6 sm:grid-cols-[repeat(auto-fit,minmax(250px,1fr))]'>
            {results.items.map((praxis) => <PraxisCard praxis={praxis} key={praxis._id} />)}
          </div> : <p className='text-center'>{t('searchBar:empty')}</p>}
          {!isHome && (results.totalPages > 1 || results.page > 1) && (
            <nav className='flex justify-center items-center gap-3 mt-6' aria-label={t('searchBar:pagination')}>
              <button type='button' className='btn btn-sm' disabled={results.page <= 1}
                onClick={() => goTo(Math.max(1, Math.min(results.page - 1, results.totalPages)))}>{t('searchBar:previous')}</button>
              <span>{t('searchBar:page', { page: results.page, total: Math.max(1, results.totalPages) })}</span>
              <button type='button' className='btn btn-sm' disabled={results.page >= Math.min(1000, results.totalPages)}
                onClick={() => goTo(results.page + 1)}>{t('searchBar:next')}</button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
