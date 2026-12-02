import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, MapPin } from 'lucide-react';
import { getMyFavorites, setFavorite } from '@/services/apiFavorites.js';
import Feedback from '@/components/Feedback.jsx';
import ConfirmAction from '@/components/dashboard/ConfirmAction.jsx';
import PracticeRating from '@/components/praxis/PracticeRating.jsx';
import { DashboardEmpty, DashboardPage, DashboardPanel, ResourceState } from '@/components/dashboard/DashboardParts.jsx';
import useDashboardResource from '@/components/dashboard/useDashboardResource.js';

export default function UserFavorites() {
  const { t } = useTranslation(['userFavorites', 'dashboard']);
  const favorites = useDashboardResource(getMyFavorites);
  const [selected, setSelected] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState(null);

  async function remove() {
    const id = selected.praxisId;
    setSelected(null);
    setRemoving(true);
    setNotice(null);
    try {
      await setFavorite(id, false);
      favorites.change((items) => items.filter((item) => item.praxisId !== id));
      setNotice({ tone: 'success', key: 'favoriteRemoved' });
    } catch {
      setNotice({ tone: 'error', key: 'favoriteRemoveFailed' });
    } finally {
      setRemoving(false);
    }
  }

  return (
    <DashboardPage title={t('favorites')} description={t('dashboard:favoritesIntro')}>
      <DashboardPanel title={t('dashboard:savedPractices')}>
        {notice && <Feedback tone={notice.tone}>{t(`dashboard:${notice.key}`)}</Feedback>}
        <ResourceState resource={favorites} errorLabel={t('loadFailed')}>
          {favorites.data?.length ? (
            <div className='dash-card-grid'>
              {favorites.data.map(({ _id, praxisId, praxis }) => (
                <article key={_id} className='df-panel dash-panel dash-card'>
                  <h3>{praxis?.title ?? t('dashboard:unavailablePracticeTitle')}</h3>
                  {praxis?.location && <p className='df-meta'><MapPin size={16} aria-hidden='true' />{praxis.location}</p>}
                  {praxis && <PracticeRating id={praxis._id} />}
                  <p className='df-muted df-card-description'>{praxis ? praxis.praxis.description : t('practiceUnavailable')}</p>
                  <div className='dash-actions'>
                    {praxis && <Link className='btn btn-primary' to={`/praxis/${praxis._id}`}>{t('view')}</Link>}
                    <button className='btn btn-outline' type='button' disabled={removing || !praxisId}
                      onClick={() => setSelected({ praxisId, praxis })}>{t('remove')}</button>
                  </div>
                </article>
              ))}
            </div>
          ) : <DashboardEmpty icon={Heart} title={t('noFavorites')}
            action={<Link className='btn btn-primary' to='/praxen'>{t('browsePraxis')}</Link>} />}
        </ResourceState>
      </DashboardPanel>
      {selected && <ConfirmAction title={t('dashboard:removeFavorite')} description={t('dashboard:removeFavoriteText', {
        practice: selected.praxis?.title ?? t('dashboard:unavailablePracticeTitle'),
      })} action={t('remove')} danger confirm={remove} dismiss={() => setSelected(null)} />}
    </DashboardPage>
  );
}
