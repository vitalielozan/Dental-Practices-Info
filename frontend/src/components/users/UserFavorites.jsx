import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getMyFavorites, setFavorite } from '@/services/apiFavorites.js';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';

export default function UserFavorites() {
  const userId = useSelector((state) => state.users.currentUser?._id);
  return <FavoriteList key={userId} />;
}

function FavoriteList() {
  const { t } = useTranslation('userFavorites');
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    const fetchFavorites = async () => {
      setLoading(true);
      try {
        const data = await getMyFavorites(request.signal);
        if (!request.signal.aborted) setFavorites(data);
      } catch (err) {
        if (!request.signal.aborted) setError(apiErrorMessage(err, t, t('loadFailed')));
      } finally {
        if (!request.signal.aborted) setLoading(false);
      }
    };
    fetchFavorites();
    return () => request.abort();
  }, [t]);

  const handleRemove = async (praxisId) => {
    if (removing || !window.confirm(t('removeConfirmation'))) return;
    setRemoving(true);
    setError('');

    try {
      await setFavorite(praxisId, false);
      setFavorites((prev) => prev.filter((f) => f.praxisId !== praxisId));
      setSuccess(t('favoritesRemoved'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(apiErrorMessage(err, t, t('errorRemovingFavorite')));
    } finally {
      setRemoving(false);
    }
  };

  if (loading) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600'></div>
      </div>
    );
  }

  return (
    <div className='max-w-4xl mx-auto px-4 py-8'>
      <div className='mb-8'>
        <h1 className='text-3xl font-bold text-gray-900 dark:text-white mb-2'>
          {t('favorites')}
        </h1>
      </div>

      {error && (
        <div className='mb-6 p-4 rounded-lg bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-800'>
          <p className='text-red-800 dark:text-red-300 text-sm font-medium'>
            {error}
          </p>
        </div>
      )}
      {success && (
        <div className='mb-6 p-4 rounded-lg bg-green-50 border border-green-200 dark:bg-green-900/20 dark:border-green-800'>
          <p className='text-green-800 dark:text-green-300 text-sm font-medium'>
            {success}
          </p>
        </div>
      )}

      {favorites.length === 0 ? !error && (
        <div className='bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center'>
          <div className='text-gray-400 dark:text-gray-500 mb-4'>
            <svg
              className='w-12 h-12 mx-auto opacity-50'
              fill='none'
              stroke='currentColor'
              viewBox='0 0 24 24'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z'
              />
            </svg>
          </div>
          <p className='text-gray-600 dark:text-gray-400 mb-4'>
            {t('noFavorites')}
          </p>
          <Link
            to='/praxen'
            className='inline-block px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors'
          >
            {t('browsePraxis')}
          </Link>
        </div>
      ) : (
        <div className='space-y-4'>
          {favorites.map((f) => (
            <div
              key={f._id}
              className='bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-all'
            >
              <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-4'>
                <div className='flex-1'>
                  <h3 className='text-lg font-semibold text-gray-900 dark:text-white'>
                    {f.praxis?.title ?? t('practiceUnavailable')}
                  </h3>
                  <div className='flex items-center gap-2 mt-3 text-sm text-gray-600 dark:text-gray-400'>
                    <svg
                      className='w-4 h-4'
                      fill='none'
                      stroke='currentColor'
                      viewBox='0 0 24 24'
                    >
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z'
                      />
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M15 11a3 3 0 11-6 0 3 3 0 016 0z'
                      />
                    </svg>
                    {f.praxis?.location}
                  </div>
                </div>
                <div className='flex gap-2'>
                  {f.praxis && <Link
                    to={`/praxis/${f.praxis?._id}`}
                    className='px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors'
                  >
                    {t('view')}
                  </Link>}
                  <button
                    onClick={() => handleRemove(f.praxisId)}
                    disabled={removing || !f.praxisId}
                    className='px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors'
                  >
                    {t('remove')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
