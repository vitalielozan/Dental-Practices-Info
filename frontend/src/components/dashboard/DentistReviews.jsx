import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { getPraxisComments } from '@/services/apiComments.js';
import { DashboardEmpty, DashboardPage, DashboardPanel, ResourceState } from './DashboardParts.jsx';
import useDashboardResource from './useDashboardResource.js';
import useOwnedPractices from './useOwnedPractices.js';

export default function DentistReviews() {
  const { t } = useTranslation(['dashboard', 'dentistHome']);
  const practices = useOwnedPractices();
  const active = practices.data?.filter(({ archivedAt }) => !archivedAt) ?? [];
  const [selected, setSelected] = useState('');
  const current = active.find(({ _id }) => _id === selected) ?? active[0];

  return (
    <DashboardPage title={t('reviews')} description={t('reviewIntro')}>
      <DashboardPanel title={t('selectPractice')}>
        <ResourceState resource={practices} errorLabel={t('dentistHome:practicesUnavailable')}>
          {current ? (
            <div className='dash-controls'>
              <label className='df-field'>
                <span>{t('practiceFilter')}</span>
                <select value={current._id} onChange={(event) => setSelected(event.target.value)}>
                  {active.map(({ _id, title }) => <option value={_id} key={_id}>{title}</option>)}
                </select>
              </label>
            </div>
          ) : <DashboardEmpty icon={Star} title={t('noActivePractices')} />}
        </ResourceState>
      </DashboardPanel>
      {current && <PracticeReviews key={current._id} practice={current} />}
    </DashboardPage>
  );
}

function PracticeReviews({ practice }) {
  const { t, i18n } = useTranslation('dashboard');
  const load = useCallback((signal) => getPraxisComments(practice._id, signal), [practice._id]);
  const reviews = useDashboardResource(load);
  const number = new Intl.NumberFormat(i18n.resolvedLanguage, { maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'medium', timeZone: 'Europe/Berlin' });
  const count = reviews.data?.length ?? 0;
  const average = count ? reviews.data.reduce((total, review) => total + review.rating, 0) / count : 0;

  return (
    <DashboardPanel title={practice.title}>
      <ResourceState resource={reviews} errorLabel={t('reviewsUnavailable')}>
        {count ? (
          <>
            <p className='df-meta df-rating mb-3'>
              <Star size={18} aria-hidden='true' />
              {t('reviewSummary', { count, rating: number.format(average) })}
            </p>
            <ul aria-label={t('reviews')}>
              {reviews.data.map((review) => {
                const created = Date.parse(review.createdAt);
                return (
                  <li className='dash-review' key={review._id}>
                    <p className='df-muted text-sm'>
                      {t('rating', { rating: number.format(review.rating) })}
                      {Number.isFinite(created) && <> · <time dateTime={review.createdAt}>{date.format(created)}</time></>}
                    </p>
                    <blockquote>{review.text}</blockquote>
                  </li>
                );
              })}
            </ul>
          </>
        ) : <DashboardEmpty icon={Star} title={t('noReviews')} />}
      </ResourceState>
    </DashboardPanel>
  );
}
