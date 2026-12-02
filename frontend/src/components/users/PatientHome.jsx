import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarCheck, CalendarDays, Clock3, Heart } from 'lucide-react';
import { getMyAppointments } from '@/services/apiAppointments.js';
import { getMyFavorites } from '@/services/apiFavorites.js';
import { appointmentDateFormat, isUpcomingAppointment } from '@/services/appointmentDisplay.js';
import AppointmentStatus from '@/components/dashboard/AppointmentStatus.jsx';
import { DashboardEmpty, DashboardMetrics, DashboardPage, DashboardPanel, ResourceState } from '@/components/dashboard/DashboardParts.jsx';
import useDashboardResource from '@/components/dashboard/useDashboardResource.js';

export default function PatientHome() {
  const { t, i18n } = useTranslation(['dashboard', 'userAppointments', 'userFavorites']);
  const user = useSelector((state) => state.users.currentUser);
  const appointments = useDashboardResource(getMyAppointments);
  const favorites = useDashboardResource(getMyFavorites);
  const [now] = useState(Date.now);
  const upcoming = appointments.data?.filter((item) => isUpcomingAppointment(item, now))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const format = appointmentDateFormat(i18n.resolvedLanguage);

  return (
    <DashboardPage title={t('welcome', { name: user.fullName })} description={t('patientIntro')}
      actions={<Link to='/praxen' className='btn btn-primary'>{t('directory')}</Link>}>
      <DashboardMetrics metrics={[
        { label: t('metricUpcoming'), value: upcoming?.length, icon: CalendarDays },
        { label: t('metricPending'), value: upcoming?.filter(({ status }) => status === 'pending').length, icon: Clock3 },
        { label: t('metricConfirmed'), value: upcoming?.filter(({ status }) => status === 'confirmed').length, icon: CalendarCheck },
        { label: t('metricFavorites'), value: favorites.data?.length, icon: Heart },
      ]} />
      <DashboardPanel title={t('nextAppointments')} actions={<Link to='/patient-appointments' className='btn'>{t('viewAppointments')}</Link>}>
        <ResourceState resource={appointments} errorLabel={t('userAppointments:loadFailed')}>
          {upcoming?.length ? (
            <ul className='dash-timeline'>
              {upcoming.slice(0, 3).map(({ _id, praxis, date, status }) => (
                <li className='dash-row dash-row-compact' key={_id}>
                  <h3>{praxis?.title || t('userAppointments:practiceUnavailable')}</h3>
                  <time dateTime={date}>{format.format(Date.parse(date))}<span>{t('userAppointments:timeZone')}</span></time>
                  <AppointmentStatus status={status} />
                </li>
              ))}
            </ul>
          ) : <DashboardEmpty icon={CalendarDays} title={t('userAppointments:noFutureAppointments')} />}
        </ResourceState>
      </DashboardPanel>
      <DashboardPanel title={t('quickActions')}>
        <div className='dash-actions'>
          <Link className='btn' to='/patient-favorites'>{t('viewFavorites')}</Link>
          <Link className='btn' to='/patient-settings'>{t('account')}</Link>
        </div>
        {favorites.error && <ResourceState resource={favorites} errorLabel={t('userFavorites:loadFailed')} />}
      </DashboardPanel>
    </DashboardPage>
  );
}
