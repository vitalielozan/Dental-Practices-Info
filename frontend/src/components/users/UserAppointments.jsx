import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { getMyAppointments, getDentistAppointments, updateAppointmentStatus } from '@/services/apiAppointments.js';

const statuses = ['pending', 'confirmed', 'declined', 'cancelled', 'completed'];

export default function UserAppointments({ dentist = false }) {
  const userId = useSelector((state) => state.users.currentUser?._id);
  return <AppointmentBoard key={userId} dentist={dentist} />;
}

function AppointmentBoard({ dentist }) {
  const { t, i18n } = useTranslation('userAppointments');
  const format = new Intl.DateTimeFormat(i18n.resolvedLanguage, { timeZone: 'Europe/Berlin', dateStyle: 'medium', timeStyle: 'short' });
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selection, setSelection] = useState(dentist ? 'pending' : 'upcoming');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    const load = dentist ? getDentistAppointments : getMyAppointments;
    load(request.signal).then((items) => {
      if (request.signal.aborted) return;
      setAppointments(items);
      setLoading(false);
    }).catch(() => {
      if (request.signal.aborted) return;
      setLoadError(true);
      setLoading(false);
    });
    return () => request.abort();
  }, [dentist, reload]);

  function refresh() {
    setLoadError(false);
    setLoading(true);
    setReload((count) => count + 1);
  }

  async function act(appointment, target) {
    if (busy || (target === 'cancelled' && !window.confirm(t('cancelConfirmation')))) return;
    setBusy(true);
    setActionError('');
    try {
      const updated = await updateAppointmentStatus(appointment._id, appointment.status, target);
      setAppointments((items) => items.map((item) => item._id === appointment._id ? {
        ...updated, praxis: item.praxis, patient: item.patient,
      } : item));
    } catch (error) {
      const stale = error.response?.status === 409;
      setActionError(stale ? 'changed' : 'actionFailed');
      if (stale) refresh();
    } finally {
      setBusy(false);
    }
  }

  const now = new Date();
  const visible = appointments.filter(({ date, status }) => {
    if (dentist) return status === selection;
    const upcoming = ['pending', 'confirmed'].includes(status) && new Date(date) > now;
    return selection === 'upcoming' ? upcoming : !upcoming;
  }).sort((a, b) => {
    const difference = +new Date(a.date) - +new Date(b.date);
    return selection === 'history' ? -difference : difference;
  });

  return (
    <section className='max-w-4xl mx-auto px-4 py-8'>
      <h2 className='text-3xl font-bold mb-2'>{t(dentist ? 'incoming' : 'myAppointments')}</h2>
      <p className='mb-4 text-sm'>{t('confirmationPolicy')}</p>
      <div role='group' className='flex flex-wrap gap-2 mb-4' aria-label={t('filterLabel')}>
        {(dentist ? statuses : ['upcoming', 'history']).map((value) => (
          <button type='button' key={value} aria-pressed={selection === value}
            className={`btn btn-sm ${selection === value ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSelection(value)}>{t(dentist ? `status.${value}` : value)}</button>
        ))}
      </div>
      {actionError && <p role='alert' className='text-error mb-3'>{t(actionError)}</p>}
      {loading ? <p role='status'>{t('loading')}</p> : loadError ? (
        <div role='alert'>
          <p>{t('loadFailed')}</p>
          <button className='btn btn-sm mt-2' type='button' onClick={refresh}>{t('retry')}</button>
        </div>
      ) : visible.length === 0 ? <p>{t('noAppointments')}</p> : (
        <ul className='space-y-3'>
          {visible.map((appointment) => {
            const date = new Date(appointment.date);
            const practice = appointment.praxis;
            return (
              <li key={appointment._id} className='card border border-base-300 p-4 gap-2'>
                <h3 className='font-semibold'>{practice?.title || t('practiceUnavailable')}</h3>
                {dentist && <p>{appointment.patient?.fullName ?? t('patientUnavailable')}</p>}
                {Number.isFinite(+date) && <time dateTime={date.toISOString()}>{format.format(date)} ({t('timeZone')})</time>}
                <p>{t(`status.${appointment.status}`)}</p>
                <div className='flex flex-wrap gap-2'>
                  {!dentist && practice?._id && !practice.archived && <Link className='btn btn-sm' to={`/praxis/${practice._id}`}>{t('toPractice')}</Link>}
                  {appointment.allowedTransitions.map((target) => (
                    <button className='btn btn-sm btn-outline' type='button' key={target} disabled={busy}
                      onClick={() => act(appointment, target)}>{t(`action.${target}`)}</button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
