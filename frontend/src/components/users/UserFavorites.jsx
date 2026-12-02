import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getMyFavorites, setFavorite } from '@/services/apiFavorites.js';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';
import Feedback from '@/components/Feedback.jsx';
import Loader from '@/components/Loader.jsx';
import { Heart, MapPin } from 'lucide-react';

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

  if (loading) return <Loader />;

  return (
    <div className='max-w-4xl mx-auto px-4 py-8'>
      <div className='mb-8'>
        <h1 className='text-3xl font-bold mb-2'>
          {t('favorites')}
        </h1>
      </div>

      {error && <Feedback tone='error'>{error}</Feedback>}
      {success && <Feedback tone='success'>{success}</Feedback>}

      {favorites.length === 0 ? !error && (
        <div className='df-panel df-empty'>
          <Heart size={28} aria-hidden='true' />
          <p className='df-muted mb-4'>
            {t('noFavorites')}
          </p>
          <Link
            to='/praxen'
            className='btn btn-primary'
          >
            {t('browsePraxis')}
          </Link>
        </div>
      ) : (
        <div className='space-y-4'>
          {favorites.map((f) => (
            <div
              key={f._id}
              className='df-panel'
            >
              <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-4'>
                <div className='flex-1'>
                  <h2 className='text-lg font-semibold'>
                    {f.praxis?.title ?? t('practiceUnavailable')}
                  </h2>
                  {f.praxis?.location && <div className='df-meta mt-3'>
                    <MapPin size={16} aria-hidden='true' />
                    {f.praxis?.location}
                  </div>}
                </div>
                <div className='flex gap-2'>
                  {f.praxis && <Link
                    to={`/praxis/${f.praxis?._id}`}
                    className='btn btn-primary'
                  >
                    {t('view')}
                  </Link>}
                  <button
                    onClick={() => handleRemove(f.praxisId)}
                    disabled={removing || !f.praxisId}
                    className='btn btn-outline btn-error'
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
