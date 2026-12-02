import { useTranslation } from 'react-i18next';

export default function AppointmentStatus({ status }) {
  const { t } = useTranslation('userAppointments');
  return <span className={`dash-status dash-status--${status}`}>{t(`status.${status}`)}</span>;
}
