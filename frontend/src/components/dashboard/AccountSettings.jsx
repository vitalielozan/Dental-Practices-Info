import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import ProfileAvatar from '@/components/users/ProfileAvatar.jsx';
import UserImage from '@/components/users/UserImage.jsx';
import UserPassword from '@/components/users/UserPassword.jsx';
import UserDelete from '@/components/users/UserDelete.jsx';
import { DashboardPage, DashboardPanel } from './DashboardParts.jsx';
import { saveLanguage } from '@/services/browserPreferences.js';

export default function AccountSettings() {
  const { t, i18n } = useTranslation(['dashboard', 'userAccount']);
  const user = useSelector((state) => state.users.currentUser);

  return (
    <DashboardPage title={t('account')} description={t('accountIntro')}>
      <div className='dash-detail-grid'>
        <DashboardPanel title={t('profileDetails')}>
          <div className='mb-4 flex flex-wrap items-center gap-3'>
            <ProfileAvatar user={user} size='size-16' />
            <UserImage className='btn' />
          </div>
          <dl className='dash-data'>
            <div><dt>{t('fullName')}</dt><dd>{user.fullName}</dd></div>
            <div><dt>{t('email')}</dt><dd>{user.email}</dd></div>
            <div><dt>{t('accountType')}</dt><dd>{t(`workspace.${user.role}`)}</dd></div>
          </dl>
        </DashboardPanel>
        <DashboardPanel title={t('preferences')}>
          <label className='df-field mb-4'>
            <span>{t('languagePreference')}</span>
            <select value={i18n.resolvedLanguage} onChange={(event) => {
              saveLanguage(event.target.value);
              void i18n.changeLanguage(event.target.value);
            }}>
              <option value='de' lang='de'>Deutsch</option>
              <option value='en' lang='en'>English</option>
            </select>
          </label>
          <p className='df-muted mb-3'>{t('passwordEffect')}</p>
          <UserPassword className='btn btn-primary' />
        </DashboardPanel>
      </div>
      <DashboardPanel title={t('accountDeletion')}>
        <p className='df-muted mb-3'>{t(user.role === 'dentist' ? 'dentistDeletion' : 'patientDeletion')}</p>
        <UserDelete className='btn btn-outline btn-error' />
      </DashboardPanel>
    </DashboardPage>
  );
}
