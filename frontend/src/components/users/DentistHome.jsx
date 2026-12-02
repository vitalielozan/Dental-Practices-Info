import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Archive, Building2, CalendarCheck, Clock3 } from 'lucide-react';
import { getDentistAppointments } from '@/services/apiAppointments.js';
import { appointmentDateFormat } from '@/services/appointmentDisplay.js';
import AppointmentStatus from '@/components/dashboard/AppointmentStatus.jsx';
import { DashboardEmpty, DashboardMetrics, DashboardPage, DashboardPanel, ResourceState } from '@/components/dashboard/DashboardParts.jsx';
import useDashboardResource from '@/components/dashboard/useDashboardResource.js';
import useOwnedPractices from '@/components/dashboard/useOwnedPractices.js';
import UserPraxenListing from './UserPraxenListing.jsx';

export default function DentistHome() {
  const { t, i18n } = useTranslation(['dashboard', 'dentistHome', 'userSettings', 'userAppointments']);
  const user = useSelector((state) => state.users.currentUser);
  const practices = useOwnedPractices();
  const appointments = useDashboardResource(getDentistAppointments);
  const active = practices.data?.filter((practice) => !practice.archivedAt);
  const pending = appointments.data?.filter(({ status }) => status === 'pending')
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const format = appointmentDateFormat(i18n.resolvedLanguage);

  return (
    <DashboardPage title={t('welcome', { name: user.fullName })} description={t('dentistIntro')}
      actions={<Link to='/add-praxis' className='btn btn-primary'>{t('dentistHome:addPractice')}</Link>}>
      <DashboardMetrics metrics={[
        { label: t('metricActive'), value: active?.length, icon: Building2 },
        { label: t('metricArchived'), value: practices.data && practices.data.length - active.length, icon: Archive },
        { label: t('metricPending'), value: pending?.length, icon: Clock3 },
        { label: t('metricConfirmed'), value: appointments.data?.filter(({ status }) => status === 'confirmed').length, icon: CalendarCheck },
      ]} />
      <DashboardPanel title={t('userSettings:myPractices')} actions={<Link className='btn' to='/dentist-practices'>{t('managePractices')}</Link>}>
        <ResourceState resource={practices} errorLabel={t('dentistHome:practicesUnavailable')}>
          {active?.length ? (
            <div className='dash-card-grid'>
              {active.slice(0, 2).map((practice) => <UserPraxenListing key={practice._id} praxis={practice} />)}
            </div>
          ) : <DashboardEmpty icon={Building2} title={t('noActivePractices')} />}
        </ResourceState>
      </DashboardPanel>
      <DashboardPanel title={t('userAppointments:incoming')}
        actions={<Link className='btn' to='/dentist-appointments'>{t('viewRequests')}</Link>}>
        <ResourceState resource={appointments} errorLabel={t('userAppointments:loadFailed')}>
          {pending?.length ? (
            <ul className='dash-timeline'>
              {pending.slice(0, 3).map(({ _id, praxis, patient, date, status }) => (
                <li className='dash-row dash-row-compact' key={_id}>
                  <div>
                    <h3>{praxis?.title || t('userAppointments:practiceUnavailable')}</h3>
                    <p>{patient?.fullName ?? t('userAppointments:patientUnavailable')}</p>
                  </div>
                  <time dateTime={date}>{format.format(Date.parse(date))}<span>{t('userAppointments:timeZone')}</span></time>
                  <AppointmentStatus status={status} />
                </li>
              ))}
            </ul>
          ) : <DashboardEmpty icon={Clock3} title={t('noPendingRequests')} />}
        </ResourceState>
      </DashboardPanel>
    </DashboardPage>
  );
}
