import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CalendarDays, MapPin, Star } from 'lucide-react';
import { getDataByIdApi } from '@/services/apiPraxen.js';
import { createAppointment } from '@/services/apiAppointments.js';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';
import usePracticeFavorites from '@/services/usePracticeFavorites.js';
import { selectAverageRatingByPraxis } from '@/state/commentsSlice.js';
import Dialog from '@/components/Dialog.jsx';
import Feedback from '@/components/Feedback.jsx';
import Loader from '@/components/Loader.jsx';
import FavoriteButton from './FavoriteButton.jsx';
import PraxisComments from './PraxisComments.jsx';

const hoursLocale = (locale) => new Intl.DateTimeFormat(locale, {
  hour: locale === 'de' ? '2-digit' : 'numeric', minute: '2-digit', timeZone: 'UTC',
});

function formatTime(value, format) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value ?? '')) return value;
  return format.format(new Date(`2000-01-01T${value}:00Z`));
}

function localDay(value, locale) {
  const day = value.trim().toLowerCase();
  for (let offset = 0; offset < 7; offset++) {
    const date = new Date(Date.UTC(2024, 0, 1 + offset));
    const format = (lang) => date.toLocaleDateString(lang, { weekday: 'long', timeZone: 'UTC' });
    if ([format('de'), format('en')].some((text) => text.toLowerCase() === day)) return format(locale);
  }
  return value;
}

export default function PraxisDetails() {
  const { id } = useParams();
  return <PracticeProfile key={id} id={id} />;
}

function PracticeProfile({ id }) {
  const { t, i18n } = useTranslation(['praxis', 'userPraxis', 'common', 'hero']);
  const [practice, setPractice] = useState(undefined);
  const { hash } = useLocation();
  const [retry, setRetry] = useState(0);
  const currentUser = useSelector((state) => state.users.currentUser);
  const favorites = usePracticeFavorites();
  const selectSummary = useMemo(() => selectAverageRatingByPraxis(id), [id]);
  const { averageRating, totalRatings } = useSelector(selectSummary);
  const reviews = useSelector((state) => state.comments.byPraxis[id]);
  const locale = i18n.resolvedLanguage;
  const time = hoursLocale(locale);

  useEffect(() => {
    const controller = new AbortController();
    getDataByIdApi(id, controller.signal).then((data) => {
      if (!controller.signal.aborted) setPractice(data);
    }).catch(() => {
      if (!controller.signal.aborted) setPractice(null);
    });
    return () => controller.abort();
  }, [id, retry]);

  useEffect(() => {
    if (practice && hash === '#practice-appointment') document.getElementById('practice-appointment')?.focus();
  }, [practice, hash]);

  return (
    <div className='df-container df-detail'>
      <Link to='/praxen' className='df-link inline-flex min-h-11 items-center gap-2'>
        <ArrowLeft size={17} aria-hidden='true' />{t('backToOverview')}
      </Link>
      {practice === undefined ? <Loader /> : practice === null ? (
        <Feedback tone='error'>
          <p>{t('failedLoadPractice')}</p>
          <button type='button' className='btn mt-2' onClick={() => {
            setPractice(undefined);
            setRetry((value) => value + 1);
          }}>{t('common:retry')}</button>
        </Feedback>
      ) : (
        <>
          <header className='df-detail-heading'>
            {practice.type && <span className='badge badge-soft badge-primary df-practice-type'>
              {practice.type === 'Klinik' ? t('clinic') : practice.type}
            </span>}
            <h1>{practice.title}</h1>
            {practice.location && <p className='df-meta'><MapPin size={18} aria-hidden='true' />{practice.location}</p>}
            {reviews && (
              <p className='df-meta df-rating'>
                <Star size={16} aria-hidden='true' />
                {totalRatings ? t('ratingSummary', {
                  count: totalRatings, total: totalRatings.toLocaleString(locale),
                  value: averageRating.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
                }) : t('noRatings')}
              </p>
            )}
            <a className='df-link inline-flex min-h-11 items-center gap-2 justify-self-start' href='#practice-appointment'>
              <CalendarDays size={17} aria-hidden='true' />{t('goToRequest')}
            </a>
          </header>
          {favorites.ids === null && <Feedback tone='error'>{t('favoritesUnavailable')}</Feedback>}
          <div className='df-detail-layout'>
            <div className='df-detail-stack'>
              <figure className='df-editorial df-detail-image'>
                <img src='/editorial/practice-placeholder.webp' width='840' height='350' alt='' decoding='async' />
                <figcaption className='df-photo-caption'>{t('hero:illustrative')}</figcaption>
              </figure>
              {(practice.praxis.description || practice.services?.length > 0) && (
                <section className='df-panel'>
                  {practice.praxis.description && <><h2>{t('praxisInfo')}</h2><p>{practice.praxis.description}</p></>}
                  {practice.services?.length > 0 && (
                    <div className={practice.praxis.description ? 'mt-6' : undefined}>
                      <h2>{t('services')}</h2>
                      <ul className='flex flex-wrap gap-2'>
                        {practice.services.map((service, index) => <li className='badge badge-soft badge-primary' key={index}>{service}</li>)}
                      </ul>
                    </div>
                  )}
                </section>
              )}
            </div>
            <aside className='df-detail-stack'>
              <section id='practice-appointment' tabIndex={-1} className='df-panel'>
                <h2>{t('requestAppointment')}</h2>
                {currentUser?.role === 'patient' ? <AppointmentForm id={id} /> : (
                  <>
                    <p className='df-muted'>{t(currentUser ? 'patientAccountRequired' : 'signInToRequest')}</p>
                    {!currentUser && (
                      <Link to='/login' state={{ practiceId: id }} className='btn btn-primary mt-3'>
                        <CalendarDays size={17} aria-hidden='true' />{t('signInAction')}
                      </Link>
                    )}
                  </>
                )}
                {favorites.isPatient && <div className='mt-3'><FavoriteButton id={id} favorites={favorites} labeled /></div>}
              </section>
              <section className='df-panel'>
                <h2>{t('contactHeading')}</h2>
                {practice.praxis.address.length > 0 && (
                  <div className='space-y-2'>
                    {practice.praxis.address.map(({ street, hausNr, zip, city }, index) => (
                      <address key={index}>{street} {hausNr}<br />{zip} {city}</address>
                    ))}
                  </div>
                )}
                {practice.praxis.contactPhone && (
                  <p className='mt-2'>
                    <a className='df-link inline-flex min-h-11 items-center' href={`tel:${practice.praxis.contactPhone.replace(/[^\d+]/g, '')}`}>
                      {practice.praxis.contactPhone}
                    </a>
                  </p>
                )}
                {practice.praxis.contactEmail && (
                  <p><a className='df-link inline-flex min-h-11 items-center' href={`mailto:${encodeURIComponent(practice.praxis.contactEmail)}`}>
                    {practice.praxis.contactEmail}
                  </a></p>
                )}
                {!practice.praxis.address.length && !practice.praxis.contactPhone && !practice.praxis.contactEmail && <p>{t('noContact')}</p>}
              </section>
              <section className='df-panel'>
                <h2>{t('hours')}</h2>
                {practice.workingHours.length === 0 ? <p>{t('noHours')}</p> : (
                  <Dialog title={t('hours')} trigger={t('allHours')}>
                    <ul className='grid gap-3'>
                      {practice.workingHours.map(({ day, open, close }, index) => (
                        <li key={index} className='flex flex-wrap justify-between gap-2'>
                          <span>{localDay(day || '', locale)}</span>
                          <span>{open && close ? `${formatTime(open, time)} – ${formatTime(close, time)}` : t('noHoursForDay')}</span>
                        </li>
                      ))}
                    </ul>
                  </Dialog>
                )}
              </section>
            </aside>
            <PraxisComments praxisId={id} />
          </div>
        </>
      )}
    </div>
  );
}

function AppointmentForm({ id }) {
  const { t } = useTranslation(['praxis', 'common']);
  const [date, setDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSuccess(false);
    if (!date) return setError(t('selectDateAndTime'));
    setBusy(true);
    try {
      await createAppointment({ praxisId: id, date });
      setDate('');
      setSuccess(true);
    } catch (failure) {
      const code = failure.response?.data?.code;
      setError(code === 'INVALID_APPOINTMENT_TIME' ? t('invalidAppointmentTime') :
        code === 'DUPLICATE_APPOINTMENT' ? t('duplicateAppointment') : apiErrorMessage(failure, t, t('errorCreatingAppointment')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className='space-y-3'>
      <p className='df-muted' id='appointment-policy'>{t('confirmationPolicy')}</p>
      <label className='df-field' htmlFor='appointment-time'>
        <span>{t('dateTime')}</span>
        <input type='datetime-local' id='appointment-time' required aria-describedby='appointment-policy'
          disabled={busy} value={date} onChange={(event) => setDate(event.target.value)} />
      </label>
      {error && <Feedback tone='error'>{error}</Feedback>}
      {success && <Feedback tone='success'>{t('appointmentRequested')}</Feedback>}
      <div className='flex flex-wrap gap-2'>
        <button type='submit' className='btn btn-primary' disabled={busy || !date}>
          {t(busy ? 'creating' : 'bookAppointment')}
        </button>
        <button type='reset' className='btn' disabled={busy} onClick={() => {
          setDate('');
          setError('');
          setSuccess(false);
        }}>{t('reset')}</button>
      </div>
    </form>
  );
}
