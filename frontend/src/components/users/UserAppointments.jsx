import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getMyAppointments, getDentistAppointments, updateAppointmentStatus } from '@/services/apiAppointments.js';
import { appointmentDateFormat, isUpcomingAppointment } from '@/services/appointmentDisplay.js';
import Feedback from '@/components/Feedback.jsx';
import AppointmentStatus from '@/components/dashboard/AppointmentStatus.jsx';
import ConfirmAction from '@/components/dashboard/ConfirmAction.jsx';
import { DashboardEmpty, DashboardPage, DashboardPanel, ResourceState } from '@/components/dashboard/DashboardParts.jsx';
import useDashboardResource from '@/components/dashboard/useDashboardResource.js';

const statuses = ['pending', 'confirmed', 'declined', 'cancelled', 'completed'];

export default function UserAppointments({ dentist = false }) {
  const { t, i18n } = useTranslation(['userAppointments', 'dashboard']);
  const resource = useDashboardResource(dentist ? getDentistAppointments : getMyAppointments);
  const [period, setPeriod] = useState('upcoming');
  const [status, setStatus] = useState(dentist ? 'pending' : '');
  const [practiceId, setPracticeId] = useState('');
  const [sort, setSort] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const format = appointmentDateFormat(i18n.resolvedLanguage);
  const [now] = useState(Date.now);

  async function act({ appointment, target }) {
    setConfirmation(null);
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await updateAppointmentStatus(appointment._id, appointment.status, target);
      resource.change((items) => items.map((item) => item._id === updated._id ? {
        ...updated, praxis: item.praxis, patient: item.patient,
      } : item));
      setFeedback({ tone: 'success', key: 'dashboard:appointmentUpdated', status: updated.status });
    } catch (error) {
      const stale = error.response?.status === 409;
      setFeedback({ tone: 'error', key: stale ? 'changed' : 'actionFailed' });
      if (stale) resource.refresh();
    } finally {
      setBusy(false);
    }
  }

  const rows = resource.data ?? [];
  const practices = [...new Map(rows
    .filter(({ praxis }) => praxis?._id && praxis.title)
    .map(({ praxis }) => [praxis._id, praxis.title])).entries()]
    .sort(([, a], [, b]) => a.localeCompare(b, i18n.resolvedLanguage));
  const descending = sort ? sort === 'latest' : !dentist && period === 'history';
  const visible = rows.filter((item) =>
    (dentist || isUpcomingAppointment(item, now) === (period === 'upcoming')) &&
    (!status || item.status === status) &&
    (!practiceId || item.praxis?._id === practiceId),
  ).sort((a, b) => (Date.parse(a.date) - Date.parse(b.date)) * (descending ? -1 : 1));

  return (
    <DashboardPage title={t(dentist ? 'incoming' : 'myAppointments')} description={t('confirmationPolicy')}
      actions={!dentist && <Link to='/praxen' className='btn btn-primary'>{t('dashboard:directory')}</Link>}>
      <DashboardPanel title={t('dashboard:appointmentList')}>
        <div role='group' className='dash-controls' aria-label={t('filterLabel')}>
          {(dentist ? ['', ...statuses] : ['upcoming', 'history']).map((value) => (
            <button type='button' key={value} aria-pressed={(dentist ? status : period) === value}
              className={`btn ${(dentist ? status : period) === value ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => dentist ? setStatus(value) : setPeriod(value)}>
              {dentist ? t(value ? `status.${value}` : 'dashboard:allStatuses') : t(value)}
            </button>
          ))}
        </div>
        <div className='dash-controls'>
          {dentist ? (
            <label className='df-field'>
              <span>{t('dashboard:practiceFilter')}</span>
              <select value={practiceId} onChange={(event) => setPracticeId(event.target.value)}>
                <option value=''>{t('dashboard:allPractices')}</option>
                {practices.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
              </select>
            </label>
          ) : (
            <label className='df-field'>
              <span>{t('dashboard:statusFilter')}</span>
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value=''>{t('dashboard:allStatuses')}</option>
                {statuses.map((value) => <option key={value} value={value}>{t(`status.${value}`)}</option>)}
              </select>
            </label>
          )}
          <label className='df-field'>
            <span>{t('dashboard:dateSort')}</span>
            <select value={descending ? 'latest' : 'earliest'} onChange={(event) => setSort(event.target.value)}>
              <option value='earliest'>{t('dashboard:earliest')}</option>
              <option value='latest'>{t('dashboard:latest')}</option>
            </select>
          </label>
        </div>
        {feedback && <Feedback tone={feedback.tone}>{t(feedback.key, {
          status: feedback.status ? t(`status.${feedback.status}`) : undefined,
        })}</Feedback>}
        <ResourceState resource={resource} errorLabel={t('loadFailed')}>
          {visible.length === 0 ? <DashboardEmpty icon={CalendarDays} title={t('noAppointments')} /> : (
            <ul className='dash-timeline' aria-label={t('dashboard:appointmentList')}>
              {visible.map((appointment) => {
                const { praxis, patient, date, allowedTransitions } = appointment;
                const start = Date.parse(date);
                return (
                  <li key={appointment._id} className='dash-row'>
                    <div>
                      <h3>{praxis?.title || t('practiceUnavailable')}</h3>
                      {dentist && <p>{patient?.fullName ?? t('patientUnavailable')}</p>}
                      {praxis?.archived && <p>{t('dashboard:archivedPractice')}</p>}
                    </div>
                    {Number.isFinite(start) ? (
                      <time dateTime={new Date(start).toISOString()}>
                        {format.format(start)}<span>{t('timeZone')}</span>
                      </time>
                    ) : <p>{t('dashboard:unavailable')}</p>}
                    <AppointmentStatus status={appointment.status} />
                    <div className='dash-actions'>
                      {!dentist && praxis?._id && !praxis.archived && <Link className='btn' to={`/praxis/${praxis._id}`}>{t('toPractice')}</Link>}
                      {allowedTransitions.map((target) => (
                        <button className={`btn ${target === 'confirmed' || target === 'completed' ? 'btn-primary' : 'btn-outline'}`}
                          type='button' key={target} disabled={busy} onClick={() => setConfirmation({ appointment, target })}>
                          {t(`action.${target}`)}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </ResourceState>
      </DashboardPanel>
      {confirmation && (
        <ConfirmAction title={t('dashboard:changeAppointment')}
          description={confirmation.target === 'cancelled' ? t('cancelConfirmation') :
            t('dashboard:confirmTransition', { status: t(`status.${confirmation.target}`) })}
          action={t(`action.${confirmation.target}`)} danger={['cancelled', 'declined'].includes(confirmation.target)}
          confirm={() => act(confirmation)} dismiss={() => setConfirmation(null)} />
      )}
    </DashboardPage>
  );
}
